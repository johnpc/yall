# Operating yall

What runs where, and what tells you when it breaks.

## Where it runs

- **yall.jpc.io**: Amplify Hosting app `d11cpo15kiygn4` (us-west-2, John's personal account),
  branch `main`, built on every push once CI passes. The invite server runs as Hosting compute; the
  backend (Cognito, AppSync, DynamoDB, Lambdas, the banners bucket) is deployed by the same build.
- **TestFlight**: `.github/workflows/ios-deploy.yml` on the Mac mini runner, after CI on `main`.
- **The Mac mini** also runs the synthetic check below.

## Alarms

- **CloudWatch → email** (`amplify/backend.ts`, only when the Hosting build has `ALERT_EMAIL`):
  `ServerErrors` fires on five 5xx answers in five minutes; `EraseErrors` on any erase-account
  failure. Both go to the `Alerts` SNS topic, whose email subscription must be confirmed once from
  the inbox. Change the address with `aws amplify update-app --environment-variables`.
- **Synthetic → text** (`scripts/synthetic.sh`, LaunchAgent `io.jpc.yall-synthetic` on the mini,
  every five minutes): opens the demo invite `e4p672xd95mv` as a guest, page and live API. Two
  failures in a row text John through BlueBubbles plus a TextBelt ping; one message more when it is
  back. State in `~/.yall-synthetic`, log in `~/Library/Logs/yall-synthetic.log`. Install or update:
  ```
  scp scripts/synthetic.sh scripts/io.jpc.yall-synthetic.plist mac-mini:~/repo/yall/scripts/
  ssh mac-mini 'cp ~/repo/yall/scripts/io.jpc.yall-synthetic.plist ~/Library/LaunchAgents/ && launchctl bootout gui/$(id -u)/io.jpc.yall-synthetic 2>/dev/null; launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/io.jpc.yall-synthetic.plist'
  ```
  `DRY_RUN=1 SLUG=nope bash scripts/synthetic.sh` walks the failure path without texting.

## Secrets

- `GEMINI_API_KEY` lives in SSM for the Amplify app (`/amplify/shared/<appId>/GEMINI_API_KEY` and
  `/amplify/<appId>/main/GEMINI_API_KEY`) and per sandbox (`npx ampx sandbox secret set`). Never in
  the repo, never in `amplify_outputs.json`.

## Notifications

Pushes go through an SNS platform application named `yall` in us-west-2, which holds the key that
Apple trusts. Until it exists, the `rsvp-push` Lambda logs "Push skipped" and nothing else breaks.
To make it, with an APNs key from the developer portal (Keys → Apple Push Notifications service):

```
AWS_PROFILE=personal bash scripts/setup-push.sh AuthKey_<KEYID>.p8
```

The App ID needs the Push Notifications capability, or the TestFlight build can't be signed.

## Shipping the iOS app

- `.github/workflows/ios-deploy.yml` runs on the Mac mini after CI passes on `main` and uploads to
  TestFlight through `johnpc/ci-workflows` (`ios-deploy-capacitor.yml`). It skips merges that touch
  nothing the native app ships (`change-paths`); a manual run always deploys. The launch smoke
  builds both products and must launch the app, never the clip (fixed in ci-workflows v1.3.2).
  TestFlight: internal group "yall team" has access to every build. It needs these repo
  secrets: `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_CONTENT`, `TEAM_ID`, `CI_KEYCHAIN_PASSWORD`,
  `DEPLOY_PAT`.
- The app's backend config comes from the live site (`npm run outputs:live`): the build waits until
  yall.jpc.io runs the same commit. Never go back to a stored copy. The client only knows the
  functions and fields in that file, so a stale one breaks new features silently.
- App IDs: `com.johncorser.yall` (app) and `com.johncorser.yall.Clip`, registered in the Developer
  portal as an **App Clip** whose parent is the app. That type is what gives its profiles
  `parent-application-identifiers`; a plain App ID with "On Demand Install Capable" ticked does not,
  and the ASC API can only create plain ones. The App Store Connect record is
  **"yall – Invites worth opening"** (Apple ID 6852261569, SKU `yall`; "yall" alone was taken).
- The Clip's Info.plist must declare `UISupportedInterfaceOrientations` (App Store Connect rejects
  the upload for iPad multitasking otherwise), and the app's entitlements name the clip in
  `com.apple.developer.associated-appclip-app-identifiers`.
- The invite page adds the App Clip card only when the server has `APPLE_APP_STORE_ID`. Leave it
  unset until the app is live on the App Store: the card points at a store listing. Amplify hands
  environment variables to the build, not to the running server, so `scripts/package-hosting.mjs`
  writes the ones the server reads into `compute/default/server.env` and `server/main.ts` loads it.
  Changing the variable in the console therefore takes a redeploy to reach the page.

## When something is wrong

- **The site 5xxs**: Amplify console → the app → Monitoring, and the compute logs under
  Hosting → Logs. A bad deploy: redeploy the previous job from the branch's job list.
- **Replies don't arrive**: the server writes `Rsvp` rows directly; check the invite server role's
  grants in `backend.ts` and the table names in `amplify_outputs.json` the build produced.
- **The muse refuses**: fifty calls a day per host is the cap (`shared/muse.ts`); otherwise the
  `muse` Lambda's logs. Bedrock access is to Claude Opus 5.5 in us-west-2; Gemini needs the
  `GEMINI_API_KEY` secret.
- **A host can't delete their account**: the `erase-account` Lambda's logs; it stops before deleting
  the Cognito user if anything fails, so the host can try again.
