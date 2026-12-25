# yall

Event invites. Hosts create events and collect RSVPs; guests reply from a link with no account.

## Non-negotiables

- **Amplify Gen 3 only** (`amplify.jsonc`, `aws amplifygen3`). Never add Gen 2 (`ampx`, `amplify/backend.ts`, `aws-amplify`).
- **Guests get speed.** `/e/:slug` is one self-contained response. No framework, no extra requests before first paint. Ionic and React belong to the host app only.
- **Guests get privacy.** `anon` has no table grants. Anything a guest needs goes through a definer function that returns only what the invite shows.
- No `any`, no written `unknown`. Data from the network is `Json` (`shared/json.ts`) until a parser has checked it.
- Never add AI attribution to commits, PRs or code.

## Where things live

- `shared/`: types, themes, artwork, dates, calendar files. Used by every other folder; imports none of them.
- `server/`: the Node server (Hono) for `/e`, `/og`, `/api`, `/.well-known`. A new top-level path also needs a `--route` in `amplify.jsonc` and an entry in `SERVER_PATHS` in `vite.config.ts`.
- `guest/`: the invite page's script. Compiled to a string and inlined by `vite.guest.ts`.
- `src/`: the host app, in feature folders. Hooks hold logic; components render.
- `migrations/`: the schema. Never edit an applied file; add one with `aws amplifygen3 local migration create`.
- `ios/`, `android/`: Capacitor shells. `ios/App/Clip` is the native App Clip.

## Patterns

- Server state is react-query. Writes go through `useListMutation`: applied on tap, rolled back on failure, never followed by a refetch.
- Every screen that fetches uses `LoadState` for loading, error, empty and ready.
- The page's script is allowed by hash in its content security policy. Don't let anything reformat that tag.

## Done means

1. A Gherkin scenario in `e2e/features/` and unit tests beside the code.
2. `npm run quality` and `npm run test:e2e` pass. Fix the code, never the gate.
3. README matches the app.
4. Deployed to `preview` and checked there. Production waits for John's yes.

## Decisions

- **RSVP from iMessage** means a fast link plus an App Clip. Link previews can't hold buttons, and an iMessage extension only works for guests who installed the app.
- **Replies poll every 10 seconds.** Gen 3 has no managed realtime.
- **Themes are drawn in code**, not photos: tiny, sharp at any size, and the same in the page, the preview and the app.
- **The server uses `postgrest-js`, not the full SDK**, which looks up a session before each call.
