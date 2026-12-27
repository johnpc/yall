<p align="center">
  <img src="assets/banner.png" alt="An invite to Sunday supper, drawn as plates and lemons on a red table" width="100%" />
</p>

# yall

**Invites worth opening.** Create an event, text the link, watch the RSVPs roll in. Guests reply in seconds, with no app and no account.

[![CI](https://github.com/johnpc/yall/actions/workflows/ci.yml/badge.svg)](https://github.com/johnpc/yall/actions/workflows/ci.yml)

## What it does

| For guests                                                     | For hosts                                                        |
| -------------------------------------------------------------- | ---------------------------------------------------------------- |
| A picture preview in iMessage, drawn for each event            | Create an event in under a minute, with a live preview           |
| Going, Maybe or Can't go, with who they're bringing and a note | Replies appear on their own, counted by people, friends deduped  |
| Add to calendar, with reminders a day and two hours before     | Edit, cancel or bring back an event; the link stays the same     |
| Tap the video call link, or get directions, or both            | Put links in the details; they're tappable in the invite         |
| See who's going, might, or is invited, if the host allows      | Six looks: Supper, Porch, Splash, Confetti, Campfire, Snow day   |
| A personal link already knows your name                        | One guest list, sorted and filtered by answer; plus-ones count   |
|                                                                | A notification for each reply, and a feed of all of them         |
| Invite a friend, who replies for themselves                    | Text every guest their own link with one tap; yall remembers who |
| After the party, the host's thanks and a link to the photos    | Leave a note and a link on the invite once it's over             |
|                                                                | Invite from contacts; nudge or remind with one tap               |
|                                                                | Repeat an event: four weeks on, guest list carried over          |

## Replying from iMessage

Apple doesn't allow buttons inside a link preview, so a tap has to open something. That something is a single HTML response of about 6 KB, or the yall App Clip once the iOS app is in the App Store.

## Use it from Claude

In Claude, go to Settings → Connectors → Add custom connector and enter `https://yall.jpc.io/mcp`. In Claude Code:

```bash
claude mcp add --transport http yall https://yall.jpc.io/mcp
```

Sign in to yall, allow it, then ask: "Make a dumpling night at our place Saturday at 7." Claude can create, change and cancel events and tell you who's coming. It can't delete events or message guests. Disconnect it any time in yall's Settings.

## How it works

```text
yall.jpc.io (Amplify Hosting)
├── /e/…  /og/…  /api/…  /.well-known/…   Node server (server/, guest/) ── DynamoDB
└── everything else                        host app (src/) ── AppSync ──── DynamoDB
                                                         └── Cognito sign-in
```

- **Invite pages** are rendered whole on the server and cached at the edge for 30 seconds. Styles, artwork and script are inlined. The script then fetches live replies, and reloads the page once if the host has edited the event since it was cached.
- **Preview images** are drawn on request. The event's version is in the address, so an edit gets a new image and everything else is cached for good.
- **Privacy:** guests have no database access. The server reads and writes for them, with a role that can reach two tables and nothing else. A guest's own reply is found by a secret only their device holds; the database stores its hash. Hosts reach only their own events and replies.
- **Sign-in** is with Apple (the system sheet on iOS, a popup on the web) or email and password. Either way it's the same account.
- **The host app** is Ionic React. It loads every event with its replies in one request, keeps the last copy on the device so it opens instantly, and applies changes before the server confirms them.

## Run it

You need Node 24 or later.

```bash
npm install
npm run outputs:fake   # placeholder backend config, only if you have none
npm run dev:fake       # the whole app on an in-memory backend, no AWS
npm run quality        # lint, types, tests, coverage, dead and duplicate code, build
npm run test:e2e       # Gherkin scenarios on the in-memory backend
```

On the fake backend, the emailed code is always `123456`.

For a real backend of your own, run `npm run sandbox`, then `npm run dev`. Pushing to `main` deploys the backend and the site through Amplify Hosting (`amplify.yml`).

## Tests

CI never touches AWS. The quality gate and the acceptance suite run on the in-memory backend in `e2e/fake/`: the real invite server, page and script on pretend tables, with the two host-app modules that talk to AWS swapped for fakes.

There is no such thing as a flaky test. A test that fails without a code change has found a bug, in the app, the test or the harness, and the fix is to find it. Playwright runs with no retries, locally and in CI; a test is never re-run, skipped, marked flaky or loosened to get green. The rules for agents and people alike are in [AGENTS.md](AGENTS.md).

```bash
VIDEO=1 npm run test:e2e      # records every scenario to test-results/
node scripts/screenshots.mjs  # host app and an invite at phone, tablet and desktop sizes
```
