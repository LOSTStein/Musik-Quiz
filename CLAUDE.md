# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Bun toolchain (dev server, bundler, test runner, package manager) + TypeScript + Tailwind v4. No linter is configured.

- `bun install` — install dependencies (lockfile is `bun.lock`).
- `bun start` — dev server (`serve.ts`, HMR). Open **http://127.0.0.1:3000**, not localhost (see below).
- `bun run build` — production build (`build.ts` → `build/`). Does NOT type-check.
- `bun test` — run all tests once; `bun test gameReducer` runs files matching a substring.
- `bun run typecheck` — `tsc --noEmit`; the only type gate, run it before considering a change green.

## Critical invariants

- **127.0.0.1, never localhost.** The Spotify app registration only lists `http://127.0.0.1:3000/callback` as redirect URI, and localStorage is per-origin, so the PKCE verifier and tokens would be stranded on the wrong origin. Two things keep this working: `src/index.tsx` redirects `localhost` → `127.0.0.1` before rendering, and `serve.ts` binds `hostname: "127.0.0.1"` explicitly (Bun's default is IPv6 `[::1]` only, which would make 127.0.0.1 unreachable). Both are load-bearing.
- **Safari is the primary target browser.** The Spotify Web Playback SDK device often never registers with the Web API there, so `useSpotifyPlayer` falls back through a device cascade: (1) in-browser SDK player → (2) any other Spotify Connect device (desktop app, phone) → (3) 30-second preview. Keep this cascade intact when touching playback.
- **Adding a scope to `SPOTIFY_SCOPES`** (`src/config.ts`) intentionally ends existing sessions: `AuthContext` checks `hasGrantedScopes` and forces a fresh login, because a refresh can never widen a token's scopes.
- **`src/services/tokenStorage.ts` is the single owner of auth localStorage keys.** No other module may read/write them directly.

## Architecture

Pure client-side SPA — no backend. Talks directly to the Spotify Web API using the OAuth PKCE flow.

**Toolchain**: Bun end to end. `serve.ts` (`Bun.serve` with an HTML import) serves the app on 127.0.0.1:3000 for every path (SPA fallback for `/callback`, `/playlist/:id`, …); `build.ts` (`Bun.build`) produces the static `build/` output. `bunfig.toml` wires `bun-plugin-tailwind` (Tailwind v4, CSS-first — no tailwind config file) and inlines `BUN_PUBLIC_*` env vars (see `src/config.ts`); `test-setup.ts` is preloaded by `bun test` to register a happy-dom DOM for the component tests. `src/index.html` is the bundler entry that pulls in `src/index.tsx`. Bun never type-checks — `tsc` (TS 6, `moduleResolution: "bundler"`) is noEmit-only.

**Auth layer** (`src/services/auth.ts`, `tokenStorage.ts`, `src/context/AuthContext.tsx`): PKCE login → `/callback` exchanges the code → tokens in localStorage. `refreshAccessToken` shares one in-flight refresh promise because Spotify rotates refresh tokens (concurrent refreshes invalidate each other).

**API layer** (`src/services/spotifyApi.ts`): a single axios instance whose request interceptor refreshes the token 60s before expiry and attaches it, and whose response interceptor retries once on 401 (after refresh) and once on 429 (after Retry-After). All Spotify calls go through this instance.

Track sources are a strategy factory: `createTrackSourceClient(source)` returns `{ getName, getRandomTrack }` for `playlist` | `album` | `liked`. Playlists/albums use a shuffle bag (load once, deal without repeats); Liked Songs shuffle a deck of *offsets* and fetch one track per round to avoid downloading a huge library. `getRandomTrack` returning null means the collection is exhausted (drives the "all tracks played" / deck-exhausted victory flows). `market=from_token` is used everywhere so relinked/region-locked tracks are handled.

**Game logic** (`src/game/gameReducer.ts`): a pure reducer with the Hitster house rules — two teams, timelines sorted by year, 10 scoring cards to win (default; names and goal are chosen in `GameSetup`), coins for song bets / challenges / buying bonus cards. All rule changes belong here (it's fully unit-tested); `useTeamGame.ts` is just a typed dispatch facade, and components stay presentational. `gameStorage.ts` is the single owner of the game's localStorage keys: the running game is saved on every change and resumed when the same deck is reopened within 12h (bump `VERSION` when `GameState` changes shape). A key rule in `reveal`: the scored year is `min(album year, original release year)` because re-releases carry newer album dates. If the players still disagree, `changeYear` (the small field shown after the flip) takes back what the reveal handed out and re-judges both placements with their year; the song bet is untouched.

**Original-year lookup** (`src/hooks/useOriginalYear.ts`, `src/utils/trackTitle.ts`, `findOriginalReleaseYear` in spotifyApi): searches Spotify for other versions of the same song (normalized title minus remaster suffixes + shared artist) and takes the earliest plausible year. A flip before the lookup has answered waits for it (max. 5s). `GameView` freezes the value at card-flip time so the reveal panel and scoring always agree.

**Playback** (`src/hooks/useSpotifyPlayer.ts`): besides the device cascade above, the progress bar runs on a local clock (anchor position + wall time) re-anchored every 5s against the authoritative source — SDK `getCurrentState()` locally, or `GET /me/player` for remote devices, with a grace window so stale polls don't override fresh user commands.

**Pages/routing** (`src/App.tsx`): `/login`, `/callback`, `/privacy` are public; `/home`, `/playlist/:id`, `/album/:id`, `/liked-songs` sit behind `PrivateRoute`. `GameView` is one page for all three source kinds (via `sourceKind` prop) and orchestrates the hooks; the optional team-game mode is layered on top with a toggle.

## Workflow

Preferred working style for this repo: root-cause analysis first with `file:line` evidence, then a phased plan; each phase should end with a green build and a commit.
