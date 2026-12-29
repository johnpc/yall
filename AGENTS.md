# yall

Event invites. Hosts create events and collect RSVPs; guests reply from a link with no account.

This file is the one set of instructions for every agent and person working here. `CLAUDE.md` is a
link to it.

## Non-negotiables

- **Amplify Gen 2** (`amplify/`, `npx ampx`, `aws amplify`). It was built on Gen 3 first; the account's Gen 3 backend limit blocked the deploy, so John chose Gen 2.
- **Guests get speed.** `/e/:slug` is one self-contained response. No framework, no extra requests before first paint. Ionic and React belong to the host app only.
- **Guests get privacy.** Guests have no AppSync access. The invite server answers for them and returns only what the invite shows (`server/items.ts`).
- No `any`, no written `unknown`. Data from the network is `Json` (`shared/json.ts`) until a parser has checked it.
- Never add AI attribution to commits, PRs or code.

## Where things live

- `shared/`: types, themes, artwork, dates, calendar files. Used by every other folder; imports none of them.
- `server/`: the Node server (Hono) for `/e`, `/og`, `/api`, `/.well-known`, and the host app's page everywhere else. A new top-level path also needs a route in `scripts/package-hosting.mjs` and an entry in `SERVER_PATHS` in `vite.config.ts`.
- `guest/`: the invite page's script. Compiled to a string and inlined by `vite.guest.ts`.
- `src/`: the host app, in feature folders. Hooks hold logic; components render.
- `amplify/functions/muse/`: the host's muse, one Lambda behind two signed-in mutations. `writeDetails`
  has Claude Opus 5.5 on Bedrock (5.6 needs a data-retention mode this account doesn't have) (Anthropic SDK, `us-west-2`, structured output) write the blurb in a
  vibe; `makeBanner` has Gemini (`GEMINI_API_KEY` secret) draw a 16:9 banner into the banners bucket
  (`amplify/storage/`). AppSync doesn't always pass `info.fieldName`, so the handler tells the two
  apart by their arguments. Banners reach guests through the server's `/b/<file>` route (the server
  role reads the bucket); the invite's `banner` is that path, and the preview image and the Clip's
  poster use it. The fake muse (`e2e/fake/museApi.ts`, `e2e/fake/banners.ts`) answers canned blurbs
  and draws the theme art, so CI never calls a model.
- `amplify/`: Cognito, the data schema, and the invite server's IAM role. The server writes `Rsvp` rows directly, so a schema change there also changes `server/items.ts`. Fields added later (`Event.callLink`, `Rsvp.guests`) are optional in the schema and defaulted when read, because older rows lack them.
- `e2e/fake/`: the in-memory backend. The real invite store runs on top of it.
- `ios/`, `android/`: Capacitor shells. `ios/App/Clip` is the native App Clip.

## Patterns

- **An event's phase lives in `shared/phase.ts`.** `timing` (upcoming, happening, over),
  `eventPhase` (the same, or canceled), `isOpen` (taking replies) and `describePhase` (the invite's
  banner) are the only way to ask where an event is in its life. The server decides refusals with it,
  the invite script re-derives it from live data so a cached page closes itself, and the host app
  sorts and gates with it. Never compare `endsAt` to the clock anywhere else. The App Clip never
  works it out: `/api/invites/:slug` answers `phase` (`state`, `open`, `label`) and the Clip shows it.
- **Headcount comes from `shared/headcount.ts`.** A reply speaks for `partySize` people and may
  name the others in `guests`. `people()` lists everyone once: a person's own reply outranks being
  listed by someone else (matched by normalised full name), so a friend who was brought along and
  then answers for themselves is counted once, with their own answer. Two direct replies under one
  name are one person who replied again (the Clip, then Safari; a change of mind): `latestByName`
  keeps the last, and the host's list says how many times they replied. Replies are kept in time
  order for that reason. Server (`toInvite`), host
  app (`groupReplies`) and the guest list all count through it; never sum `partySize`.
- **After the party** (`Event.afterNote`, `Event.afterLink`, both optional): once the event is
  over, the invite shows the host's note and link where the reply bar was (`server/invitePage.ts`
  `after`, `guest/after.ts`, the Clip's card), and the event page offers `AfterParty` to write
  them. Only `isWebAddress` links (http or https) are ever rendered as links. They live beside
  `canceled` on `HostEvent`, not in `EventDetails`, so the editor never overwrites them.
- **Who a typed name means is `shared/names.ts`.** Guests name plus-ones loosely ("Shai 🥄") and
  spell themselves their own way ("Kody", "Kim"); the host's list has address-book names.
  `resolve` matches exactly, then nearly (same last name, a short form or one letter off), then
  by first name alone, and only when one person on the list fits. `shared/roster.ts` uses it, so a
  guest someone else answered for stands with that answer (`standing().via`), on the host's list
  and in the invite's Invited group alike.
- **The event page has one guest list** (`src/features/guests/rows.ts`): everyone invited plus
  anyone who replied without being on it, one row each, going → maybe → can't go → no reply, with
  a filter. It starts folded on the phone and open above 48rem (`useWide`, the layout's breakpoint),
  as does "More actions"; the headcount (with "Awaiting RSVP" once there's a list) and "Text N
  invites" sit above it. Guests join the list only from contacts ("Invite from contacts" under
  "Share Invite Link"); there is no form for typing a name and number. Nudge, remind, repeat,
  cancel and delete live under "More actions", each with a line saying what it does; a canceled
  event offers "Bring event back" where the share button was. The page opens with "You're
  hosting! (view as guest)", and the card carries the invite's badge (`describePhase`: "In 4
  days", "This event is canceled") with the place and details under it.
- **Hosts can answer for a guest** who told them in person ("Set their RSVP" on a list row).
  It is an ordinary `Rsvp` row the host writes through AppSync (create/update are allowed on
  their own replies only), with the id `host-<guestId>` (`shared/hostAnswer.ts`) and the guest's
  list name. Offered only while nobody else has answered for them. The guest's own reply through
  their link carries the same name and is newer, so it outranks the host's; the push Lambda
  skips host answers.
- **Repeat this event** (`/events/:id/next`) opens the editor with `nextDraft`: the same event four
  weeks on (same weekday and hour), saved as a new event. `useCopyGuests` then puts the old guest
  list on it, each guest with a fresh personal link; replies never carry over.
- Web addresses in the details become links (`shared/links.ts` on the server, `NSDataDetector` in
  the Clip). A video call is its own field, `callLink`: directions and "Join at …" sit side by side.
- **The guest list** (`src/features/guests/`, `Guest` model) is who the host invited: name and phone,
  with the row's id as the secret in that guest's personal link (`/e/<slug>?g=<id>`). The page and
  the Clip send it as `x-guest-key`; the server fills the name in and stamps the reply's `guestId`.
  `shared/roster.ts` decides where each invited guest stands (link first, then name), who to nudge
  and who to remind. Texts open Messages through `sms:` links (`shared/sms.ts`): yall never sends a
  message itself. On a computer the message is copied instead. The list's actions sit in one row
  under its heading (Text N invites, Nudge N, Remind N); the add form folds to "Add someone" once
  the list has people. "Mark texted" / "Texted <day>" is a toggle with a check icon, never a
  dotted link. "From contacts" is the system
  picker in the iOS app (`ios/App/App/ContactPickerPlugin.swift`, `CNContactPickerViewController`,
  multi-select, no Contacts permission: the app sees only what the host taps) and the Contact
  Picker API in Chrome on Android; elsewhere the button is hidden (`src/features/guests/contacts.ts`).
- **Texting everyone at once** goes through an Apple Shortcut, because iOS lets no app send a text by
  itself. `textEveryoneLink` (`src/features/guests/batch.ts`) hands `yall-texts` one text per guest
  who hasn't had one (`untexted` in `shared/roster.ts`); it sends them in order and calls back, to
  `yall://events/<id>?texted=…` in the iOS app and the page's own address on the web. Only then does
  `useTextedReturn` set `Guest.textedAt`. The host can correct any guest by tapping their "Texted"
  line. The shortcut is built and signed by `scripts/build-shortcut.mjs` on a signed-in Mac and
  committed as `public/yall-texts.shortcut`; it refuses texts without a yall invite link, since any
  page can ask iOS to run it. Hosts install it once, so keep what it takes stable.
- **Replies become notifications** in `amplify/functions/rsvp-push/`, off the Rsvp table's stream, so a
  guest never waits for one. New replies and real changes only (`isNews`). It reads the host's
  iPhones from the `Devices` table (written by `rememberDevice`, `functions/devices/`), and sends
  through the SNS platform application `yall`. Only the iOS app gets them (`features/activity/pushApi.ts`).
- **The activity feed** (`/activity`, `src/features/activity/`) is where a notification leads: every
  reply to every event by `updatedAt`. A reply is one row, so the feed shows a guest's latest answer,
  not each one. `shared/replyNews.ts` words it for both.
- **Guests see the list too**, when `showGuestList` is on: going, maybe, and `invited` (on the host's
  list, no answer yet), names only. `Guest.id` is the secret in a personal link and `phone` is the
  host's, so neither may ever reach an `Invite`. Who declined is never shown.
- **Guests invite friends** with the invite's own link (`guest/friends.ts`, `ShareLink` in the Clip),
  never the address on screen: that may be a personal link, and the friend would reply as someone else.
- The invite script's reply sheet reports refusals by key (`MESSAGES` in `guest/replies.ts`). A
  refusal in `CLOSES_INVITE` means the page is out of date, so the sheet asks for a live refresh.
- **Guests are remembered by cookie** (`server/guestIdentity.ts`): name and token, HttpOnly, renewed on
  each visit. The page also keeps the token in localStorage, but Safari erases that after a week away,
  so never rely on it alone. Cookies are set only on `/api`: `/e/` pages are cached for everyone. The
  page adopts whatever token the live answer carries: when a personal link names someone other than
  the guest the device remembers, the server hands out a fresh token so the first guest's reply stays
  theirs.
- **Deleting an account happens on the server**, in one call: the `deleteAccount` mutation runs
  `amplify/functions/erase-account/`, which removes the host's grants (connected apps first, so none
  can add an event meanwhile), events, banners, replies and guest lists through the owner indexes,
  unlinks Apple, and deletes the Cognito user last, so a failure part-way leaves an account that can
  try again. The client only calls it and forgets its tokens. The fake does the same with
  `eraseHost`.
- Server state is react-query. Writes go through `useListMutation`: applied on tap, rolled back on failure, never followed by a refetch.
- Every screen that fetches uses `LoadState` for loading, error, empty and ready.
- **Phone first, then wide.** Above 48rem (iPad portrait and up) `.page` widens, the event list
  goes two across, and the event page lays out by `grid-template-areas` (invite, sharing and the
  guest list left; who answered right) with the same DOM as the phone. On the phone an event with
  replies reads card, replies, share, guest list; a fresh one leads with Send the invite. One
  primary button per state: while invites still have to go out to the list, "Text N invites" is
  it and the share button steps back to an outline. The invite page
  dims its ground and pales its ink under `prefers-color-scheme: dark` (`palette` in
  `server/inviteHead.ts`); the art keeps the theme's colours. Look at `scripts/screenshots.mjs`
  output at every size before calling layout work done.
- The page's script is allowed by hash in its content security policy. Don't let anything reformat that tag.

## Sign in with Apple

- One path for web and iOS: Apple hands the app an identity token, and `amplify/auth/apple/` (four
  Cognito triggers in one function) checks it. Accounts are keyed by email address, so Apple and
  email sign-in with the same address are one host.
- iOS uses the system sheet through `ios/App/App/AppleSignInPlugin.swift`, registered in
  `BridgeViewController`. The web uses Apple's popup. Android offers neither.
- An email sign-up nobody confirmed can be claimed by whoever Apple vouches for; its old password is
  replaced first, because anyone could have started it. Cognito refuses that first attempt, so
  `apple/cognito.ts` answers twice.
- **Deleting an account unlinks it from Apple**, which App Review requires. Signing in sends Apple's
  one-time code to `linkApple`, which keeps a refresh token in the `AppleLinks` table
  (`amplify/functions/apple-links/`); `erase-account` revokes it. Hosts who last signed in before
  December 26, 2026 have no token until they sign in with Apple again. Signed with
  `APPLE_SIGN_IN_KEY`, an Amplify secret each sandbox and both functions need.
- The web button shows only when Amplify Hosting has `VITE_APPLE_SERVICES_ID`
  (`com.johncorser.yall.signin`, domain `yall.jpc.io`, return URL `https://yall.jpc.io/`). It can't
  work on localhost: Apple requires a registered https domain.

## The MCP server

- `/mcp` (`server/mcp/`) gives a connected app six tools over one host's events. `server/hostEvents.ts`
  is the only way they reach data, and every call there names the owner.
- We are our own OAuth server (`server/connect/`), because Cognito can't register clients on the fly.
  Consent is `/connect` in the host app, which proves who the host is with their Cognito identity token.
- **Only callbacks in `shared/connectRequest.ts` can ever receive a code**: Claude's and loopback.
  Anyone may register a client, so that list is the security boundary. Adding an app means adding its
  exact callback there.
- Codes and tokens are stored as hashes in the `Grants` table, which nothing but the server can reach.
- **Rate limits count in the `Quota` table** (`server/quota.ts`): one row per key and window, one
  conditional `UpdateItem`, expired by TTL. `/oauth/register` and `/oauth/token` allow
  `OAUTH_PER_MINUTE` per address (`x-forwarded-for`; "local" without a proxy), answering 429
  `slow_down`. The muse allows `MUSE_DAILY` calls per host per day (`shared/muse.ts`) and refuses
  with `MUSE_RESTING`, the one muse error the app shows word for word. The fake tables count too,
  so the acceptance test hammers a real limiter.
- Tools take local time plus an IANA zone. Don't accept offsets: models get them wrong around DST.
- There is no delete tool, on purpose.

## Tests

- **There is no such thing as a flaky test.** A test that fails without a code change has found a
  bug: in the app, in the test, or in the harness. Find it and fix it. Never re-run to get green,
  never add retries (Playwright runs with `retries: 0`, in CI too), never mark a test flaky, skip it,
  or loosen an assertion to make it pass. Timing-dependent steps wait on a condition with a budget
  that is a multiple of the real delay (see `POLL_BUDGET`), never on a sleep.
- **CI never touches AWS.** `npm run outputs:fake` writes a placeholder `amplify_outputs.json` and
  `E2E_FAKE=1` swaps the modules that talk to AWS (`FAKES` in `e2e/fake/plugin.ts`) for `e2e/fake/`. The
  real invite server, page and script run unchanged on in-memory tables. Everything in
  `.github/workflows/ci.yml` runs on that; a job that needs the production backend is a job that
  doesn't belong in CI.
- Every `.feature` file must be reached by a CI matrix area (`npm run check:features` fails
  otherwise), so a new feature directory needs a line in `ci.yml`.
- Acceptance runs headless on a phone-sized viewport. Before calling UI work done, look at it:
  `VIDEO=1 npm run test:e2e` records every scenario to `test-results/`,
  `scripts/screenshots.mjs` captures the host app and an invite at phone, tablet and desktop sizes,
  and `scripts/recordings.mjs` records the real flows (host creates, guest replies with plus-ones,
  the friend replies too, host sees the headcount) as videos.
- **The App Clip has a UI test.** `ios/App/ClipUITests` launches the Clip with `_XCAppClipURL`
  (the test reads `CLIP_URL`; pass it as `TEST_RUNNER_CLIP_URL`), taps Going, names a friend, sends
  and opens the calendar sheet. `scripts/ios-clip-demo.sh <udid>` runs it against the fake dev
  server while recording the simulator to `recordings/ios-clip.mov`. The target was added with
  `scripts/add-clip-ui-tests.rb` (xcodeproj gem); re-run it if the project is regenerated. The mini's
  Xcode 27 has no Simulator.app, so simulators are headless there: `simctl io` for pictures, XCUITest
  for taps.

## Secrets

How secrets are stored and set: `docs/operations.md`. Never in the repo, never in
`amplify_outputs.json`.

## Shipping the iOS app

The TestFlight pipeline, App IDs, the App Store Connect record and the Clip's quirks:
`docs/operations.md`. The build takes its backend config from the live site (`npm run outputs:live`),
never from a stored copy.

## Operations

`docs/operations.md` is the runbook: where it runs, the CloudWatch alarms (email, only when
Hosting has `ALERT_EMAIL`), the synthetic check on the Mac mini that texts John, and what to look
at when something is wrong.

## The bundle

The host app ships as four chunks: `ionic` (Ionic core, its router, ionicons), `react`, `amplify`
(auth, data, graphql) and the app's own `index` with react-query, plus lazy pages. The vendor
chunks change only when a dependency does, so a release re-downloads a few dozen kB. Ionic core is
the bulk (about 450 kB minified) and is already tree-shaken per component; the icons cost 23 kB.
`npm run bundle:report` attributes each chunk's minified bytes to packages through the source maps;
run it before believing any claim about what's heavy.

## Adding a package

`npm install <pkg>` can drop nested Amplify CDK entries that `npm ci` insists on, which fails CI and
the hosted build. Run `npm install --package-lock-only` afterwards. `npm run check:lock` (part of
`npm run quality`) catches it.

## Done means

1. A Gherkin scenario in `e2e/features/` and unit tests beside the code.
2. `npm run quality` and `npm run test:e2e` pass. Fix the code, never the gate.
3. README matches the app.
4. If `amplify/` or `server/` changed, checked against a real sandbox: the fake can't catch authorization mistakes.

## Decisions

- **RSVP from iMessage** means a fast link plus an App Clip. Link previews can't hold buttons, and an iMessage extension only works for guests who installed the app.
- **Replies poll every 10 seconds.** AppSync subscriptions only fire for AppSync mutations, and replies are written straight to DynamoDB.
- **Themes are drawn in code**, not photos: tiny, sharp at any size, and the same in the page, the preview and the app.
- **The server reads DynamoDB directly**, not through AppSync or a Lambda resolver: fewer hops, and no second cold start.
- **`Event.id` is the invite's slug.** Opening an invite is a lookup by key.
