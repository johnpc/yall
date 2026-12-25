# yall

Event invites. Hosts create events and collect RSVPs; guests reply from a link with no account.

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
- `amplify/`: Cognito, the data schema, and the invite server's IAM role. The server writes `Rsvp` rows directly, so a schema change there also changes `server/items.ts`.
- `e2e/fake/`: the in-memory backend. The real invite store runs on top of it.
- `ios/`, `android/`: Capacitor shells. `ios/App/Clip` is the native App Clip.

## Patterns

- Server state is react-query. Writes go through `useListMutation`: applied on tap, rolled back on failure, never followed by a refetch.
- Every screen that fetches uses `LoadState` for loading, error, empty and ready.
- The page's script is allowed by hash in its content security policy. Don't let anything reformat that tag.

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
