# Need A Rec?

![A screenshot of the website](docs/screenshots/homepage.png)

Need a movie suggestion? This repository contains a Node.js web app that serves a theater-themed movie recommendation frontend and API routes for recommendations, search, accounts, and saved taste data.

## Overview (current state)

- Server: `src/server.js` is a custom Node HTTP server that serves `public/` and exposes API endpoints under `/api/*` for recommendations, search, chat, provider lookup, accounts, saved taste data, and privacy controls.
- Frontend: `public/` contains the static app with an animated poster wall, four-movie mood picker, genre/actor search, recommendation details, chat, account and taste profile modals, and a watch list, plus the privacy and accessibility pages.
- Recommendations: picks, "more like this", surprise picks, and genre/actor results come from the site's own engine in `src/recommender.js`, which ranks TMDB data without an AI model. See `docs/recommendation-algorithm.md`.
- AI integration: Gemini powers only the chat assistant, when `GEMINI_API_KEY` is set.
- Movie data: The Movie Database (TMDB) is used for title search, genre/actor discovery, poster artwork, recommendation data, trailers, animated poster-wall data, external TMDB links, and US watch-provider lookup when `TMDB_API_KEY` or `TMDB_ACCESS_TOKEN` is configured. Curated media entries cover editorial picks such as *The Long Goodbye*, and an optional YouTube Data API key adds automatically selected video essays for other titles.
- Accounts and taste data: Turso/libSQL storage supports username/password accounts, optional Google sign-in, sessions, the watch list, liked/disliked/watched feedback, 1-5 ratings, and hidden movies. Saved taste shapes recommendations. Users can download or delete their data.

## System architecture

These diagrams predate the site's own recommendation engine, so they still show Gemini making pick recommendations.

### Overall system

![Overall system architecture](docs/architecture/overall-system-architecture.png)

### Backend flow

![Backend flow](docs/architecture/backend-flow.png)

### UX flow

![UX flow](docs/architecture/ux-flow.png)

## Features

- Chat-based movie recommendations via Gemini (when `GEMINI_API_KEY` is set).
- Pick-based recommendations from up to four selected movies, "more like this", and a one-movie surprise, all from the site's own engine.
- Genre and actor search ranked by the same engine.
- Filters for runtime, decade, and US subscription services.
- "Not interested" to keep a movie out of future results.
- Clickable recommendation results with expanded details, poster-linked YouTube trailers, optional embedded video essays, external links, and TMDB provider lookup.
- Accounts with a password or, once configured, Google sign-in. Google can be linked to and unlinked from a password account.
- Site lock: until the PIN is entered, visitors see only the poster wall and a PIN box, and the server refuses everything else. The PIN is needed again after 3 minutes without use, or when it changes. A playing video counts as use.
- Account merging: choosing Link Google with a Google account that already made its own password-free account offers to merge it into the signed-in password account. Saved and hidden movies move over, the newer entry wins for duplicates, and nothing happens until it is confirmed.
- Password recovery without email: each password account gets eight one-time recovery codes.
- Rate limits on logins, chat, recommendations, and lookups.
- Phone layout: the same tools and look as desktop, with larger tap targets, window titles and Close buttons that stay in view, and a back button or swipe that closes the open window before leaving the site.
- Installable app (PWA): opens offline, and the installed app keeps a read-only copy of your watch list and history. See [docs/pwa.md](docs/pwa.md).
- Data controls: download everything stored about you, clear taste data, or delete the account.
- Watch list and taste profile flows for saving movies, marking likes/dislikes, and removing saved feedback.
- Endpoints:
  - `GET /api/site-config` - public contact and which optional features are on.
  - `POST /api/chat` - Gemini chat.
  - `POST /api/movies/recommendations` - recommendations from picks.
  - `POST /api/movies/more-like` - movies similar to one movie.
  - `POST /api/movies/surprise` - one movie for tonight.
  - `GET /api/movies/related?query=...` - genre or actor results; also takes `runtimeMax`, `decade`, `providers`, and `excludeIds`.
  - `GET /api/movies/search?query=...` - TMDB title search.
  - `GET /api/movies/providers?movieId=...` - TMDB watch-provider lookup.
  - `GET /api/movies/media?movieId=...&title=...&year=...` - TMDB trailer and optional YouTube essay lookup.
  - `GET /api/movies/poster-wall` - poster wall data for the animated background.
  - `GET|POST|DELETE /api/movies/feedback` - read (`?status=liked,watched`), save (with an optional 1-5 `rating`), or remove feedback.
  - `GET|POST|DELETE /api/movies/hidden` - list, add, or bring back "Not interested" movies.
  - `GET /api/auth/me` - current session status.
  - `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout` - password accounts.
  - `POST /api/auth/reset-password` - reset a forgotten password with a recovery code.
  - `POST /api/auth/google/start`, `GET /api/auth/google/callback` - Google sign-in, linking, and confirming who is signed in.
  - `DELETE /api/auth/google` - unlink Google (needs a password on the account).
  - `GET /api/profile` - signed-in user profile and taste data.
  - `GET /api/account/export` - download everything stored about the user.
  - `POST /api/account/password` - change the password, or set a first one on a Google-only account.
  - `POST /api/account/recovery-codes` - make a new set of recovery codes.
  - `DELETE /api/account/taste-data` - clear feedback, ratings, and hidden movies.
  - `DELETE /api/account` - delete the account and all its data.
  - `GET|POST|DELETE /api/account/merge` - preview, confirm, or cancel a waiting account merge. An offer lasts 10 minutes.

## Requirements

- Node.js 18 or newer.

## Environment variables

- `GEMINI_API_KEY` - (optional) API key for Gemini; needed only for chat.
- `GEMINI_MODEL` - (optional) Gemini model name; defaults to `gemini-2.5-flash`.
- `TMDB_API_KEY` or `TMDB_ACCESS_TOKEN` - (optional) TMDB credentials; needed for recommendations, search, live posters, and provider lookup.
- `YOUTUBE_API_KEY` - (optional) YouTube Data API v3 key for automatic video-essay embeds. Without it, the video-essay section stays hidden.
- `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` - (optional) Turso database credentials for account storage. For local development, a `file:` URL such as `file:local.db` works without a token.
- `SESSION_SECRET` - required when account storage is enabled; use a long random string. Changing it logs everyone out and makes every saved recovery code stop working.
- `SITE_PIN` - PIN of 4 to 12 digits that keeps the whole site private. While it is blank or invalid the site stays locked for everyone; set it to `off` to open the site. Six or more digits are much harder to guess.
- `AUTH_INVITE_CODE` - (optional) shared code required for new accounts when set, including new Google users.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` - (optional) Google sign-in. It stays off until all three are set and accounts are enabled.
- `CHAT_DAILY_LIMIT` - (optional) most chat messages the whole site sends to Gemini per UTC day; defaults to `500`. `0` turns chat replies off.
- `TRUST_PROXY_HOPS` - (optional) how many trusted proxies sit in front of the server; defaults to `0`. See [Rate limits](#rate-limits).
- `CONTACT_EMAIL` - (optional) public contact address for the privacy and accessibility pages. Blank by default.
- `PORT` - (optional) server port (default: `3000`).

The server logs helpful warnings on startup if keys are missing.

## Run locally

1. Install Node.js 18+.
2. (Optional) Copy `.env.example` to `.env` and add your API keys.

```bash
npm install
```

```bash
npm start
# or
node src/server.js
```

Open http://localhost:3000.

## Set up Google sign-in

1. Open the [Google Cloud console](https://console.cloud.google.com/) and create or choose a project.
2. Open **Google Auth Platform** and complete the branding details: app name, support email, home page, and privacy policy (`https://your-domain/privacy`).
3. Under **Audience**, choose **External**. While the app is in testing, add the Google accounts allowed to sign in as test users. Publish it when you are ready for everyone.
4. Under **Data Access**, the app needs only the `openid` and `profile` scopes. It does not ask for an email address.
5. Under **Clients**, create a client of type **Web application**.
6. Add an authorized redirect URI for each address you use. The path is always `/api/auth/google/callback`:
   - Local: `http://localhost:3000/api/auth/google/callback`
   - Live: `https://your-domain/api/auth/google/callback`
7. Save the client ID and secret straight away, because the secret is shown only once. Put them in `.env`, or in your host's environment settings, as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
8. Set `GOOGLE_REDIRECT_URI` to the exact URI registered for that environment, then restart the server.

`GET /api/site-config` returns `"googleEnabled": true` once it is on. Visit the site at the same host as the redirect URI: signing in from `127.0.0.1` fails if the URI says `localhost`.

## Passwords and recovery codes

The site collects no email address, so it cannot send reset links. Instead, a new password account gets eight one-time recovery codes, shown once. Any one of them, with the username, sets a new password and signs out every session. Only keyed hashes of the codes are stored.

- Accounts made before this feature have no codes until the user makes a set while signed in.
- Making a new set cancels the old one.
- Someone who loses both the password and the codes cannot get back in, unless a Google account is linked.
- Google-only accounts confirm with Google again before setting a first password or deleting the account. Google shows its account chooser, but it may not ask for the Google password again.

## Rate limits

| What | Limit per visitor address |
|---|---|
| Failed logins for one username | 5 tries, then waits of 5 seconds that double up to 5 minutes |
| Failed logins for any username | 20 tries, then the same growing waits |
| Password resets | Same as logins, counted separately |
| Password checks while signed in | 5 tries per account, then the same growing waits |
| New accounts | 20 per hour |
| Google sign-in starts and returns | 20 of each per 10 minutes |
| Chat | 8 per minute and 60 per hour, per address and per account |
| Recommendations, surprise, genre and actor search | 30 per minute together |
| Title search and streaming lookup | 120 per minute together |
| Trailers and video essays | 30 new lookups per minute |
| Poster wall | 20 per minute |

One username also slows down after 50 failures from all addresses together, by at most a minute at a time. Addresses that logged in to it within the last week skip that wait. `CHAT_DAILY_LIMIT` caps chat for the whole site. A refused request gets status 429, a `Retry-After` header, and a sentence saying when to try again.

**Set `TRUST_PROXY_HOPS` when you deploy behind a proxy.** Most hosts put one in front of the app. Without this setting every visitor appears to come from the proxy's address, so they all share one limit. Set it to the number of proxies you trust, usually `1`. The server then reads the visitor's address that many places from the right of `X-Forwarded-For`. Setting it too high, or setting it with no proxy, lets visitors fake their address.

Counters live in memory. They belong to one server process and reset when it restarts, including the daily chat count. If you run several copies, each one counts separately. For a firm spending cap, also set a quota or budget in Google Cloud.

## Run the tests

```bash
npm test
```

The tests use temporary file databases, a stub engine, and a fake Google provider. They need no API keys.

## Where to look in the code

- Server: `src/server.js` - routes, TMDB, Gemini chat, and password accounts.
- Recommendation engine: `src/recommender.js`.
- Accounts and privacy: `src/account.js` (Google sign-in routes, export, deletion, hidden movies), `src/account-merge.js` (merging a Google-only account), `src/google-oauth.js` (sign-in protocol), and `src/database.js` (tables and migrations).
- Site lock: `src/site-lock.js` (PIN check and what a locked visitor can load), with `public/lock.html`, `public/lock.css`, and `public/lock.js`. The poster wall is shared through `public/poster-wall.js`.
- Passwords and limits: `src/passwords.js` (hashing and recovery codes), `src/password-routes.js`, and `src/rate-limit.js`.
- Static files: `src/static-files.js` (compression, revalidation, build stamp). Offline and install: `public/sw.js`, `public/pwa.js`, and `public/manifest.webmanifest`.
- HTTP helpers: `src/http.js` - request bodies, cookies, origin checks, and security headers.
- Tests: `test/`.
- Frontend: `public/index.html`, `public/app.js`, `public/site.js`, and the stylesheets beside them.
- Static assets: `public/assets/`.

## Notes

- Keep real API keys out of source control; use `.env`.

## License

- No license specified.
