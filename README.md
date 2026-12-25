<p align="center">
  <img src="assets/banner.png" alt="An invite to Sunday supper, drawn as plates and lemons on a red table" width="100%" />
</p>

# yall

**Invites worth opening.** Create an event, text the link, watch the RSVPs roll in. Guests reply in seconds, with no app and no account.

[![CI](https://github.com/johnpc/yall/actions/workflows/ci.yml/badge.svg)](https://github.com/johnpc/yall/actions/workflows/ci.yml)

## What it does

| For guests                                                 | For hosts                                                      |
| ---------------------------------------------------------- | -------------------------------------------------------------- |
| A picture preview in iMessage, drawn for each event        | Create an event in under a minute, with a live preview         |
| Going, Maybe or Can't go, plus a headcount and a note      | Replies appear on their own, counted by people                 |
| Add to calendar, with reminders a day and two hours before | Edit, cancel or bring back an event; the link stays the same   |
| See who else is going, if the host allows it               | Six looks: Supper, Porch, Splash, Confetti, Campfire, Snow day |

## Replying from iMessage

Apple doesn't allow buttons inside a link preview, so a tap has to open something. That something is a single HTML response of about 6 KB, or the yall App Clip once the iOS app is in the App Store.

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
