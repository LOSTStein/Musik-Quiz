# Musik Quiz

A music timeline guessing game in the browser, played with your own Spotify library.
A hidden song plays, and you guess where its release year fits on your timeline.

> **Disclaimer:** Personal hobby and learning project. Not affiliated with, endorsed by,
> or sponsored by Spotify or Jumbo (makers of the board game *Hitster*). All music and
> metadata come from Spotify via your own account.

## Features

- Play from any playlist, album or your Liked Songs, with no repeats within a session
- Hidden cover and title, revealed with a card flip
- Original release year lookup, so remasters and re-releases score with the right year
- Optional two-team game mode: timelines, coins, song bets, bonus cards, first to 10 wins
- Playback via the in-browser Spotify player, any other Spotify Connect device, or a 30-second preview as fallback (works on Safari)

## Requirements

- [Bun](https://bun.sh) 1.2 or newer
- A Spotify account (**Premium** is needed for full-song playback)
- Your own Spotify app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)

## Setup

### 1. Create a Spotify app

1. In the Developer Dashboard, click **Create app**.
2. Add the redirect URI `http://127.0.0.1:3000/callback` (use `127.0.0.1`, **not** `localhost`).
3. Select **Web API** and **Web Playback SDK**.
4. Copy the **Client ID**. No client secret is needed (the app uses the PKCE flow).
5. While the app is in development mode, only Spotify accounts you add under
   **User Management** can log in.

### 2. Configure and run

```bash
git clone https://github.com/LOSTStein/Musik-Quiz.git
cd Musik-Quiz
bun install
cp .env.example .env   # then set BUN_PUBLIC_SPOTIFY_CLIENT_ID
bun start
```

Open **http://127.0.0.1:3000**.

## Scripts

| Command             | Description                                   |
| ------------------- | --------------------------------------------- |
| `bun start`         | Dev server with hot reload on 127.0.0.1:3000  |
| `bun run build`     | Production build into `build/`                |
| `bun test`          | Run the test suite                            |
| `bun run typecheck` | Type-check with `tsc`                         |

## Deployment

`bun run build` produces a static site in `build/`. Host it anywhere that serves
`index.html` for all paths (SPA fallback), and register
`https://<your-domain>/callback` as an additional redirect URI in your Spotify app.

## Tech stack

React 18, TypeScript, Tailwind CSS v4, Bun (dev server, bundler, test runner),
Spotify Web API and Web Playback SDK.

## License

[MIT](LICENSE)
