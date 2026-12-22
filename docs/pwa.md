# Installable app (PWA)

## What it must do

| # | Requirement |
|---|---|
| 1 | Install from Chrome, Edge, and Android with the browser's own prompt, and from iPhone and iPad with written steps. |
| 2 | Offer installing through one quiet button near the footer, hidden once installed or where installing is not possible. |
| 3 | Open offline, and say plainly what needs a connection. |
| 4 | In the installed app, show the watch list and history offline as last saved, read-only. |
| 5 | Erase that saved list on logout, account deletion, or when a different person signs in. |
| 6 | Let an unlocked device open offline without the PIN, but let the server decide whenever there is a connection. |
| 7 | Update by itself after a deploy, with no version number to remember. |
| 8 | Load faster for everyone, installed or not. |

**Out of scope for now:** push notifications, offline edits, offline recommendations or search, and app store listings.

## How it works

- **Pages** always ask the server first, so the PIN is checked on every online visit. With no answer in 6 seconds, or a
  502, 503, or 504, the saved page is used.
- **Scripts and styles** come from the saved copy. Their addresses end in a build stamp that the server makes from
  everything in `public/`, so a new deploy always means new addresses. Restart the server after editing those files.
- **API answers** are never saved by the service worker.
- **The lock:** the PIN page carries an `X-Site-Locked` header. After 3 quiet minutes it says `idle`, and the saved copy
  stays so the app can still open offline. After a PIN change or 30 days away, the service worker erases the app files,
  saved list, and posters.
- **Offline limits:** the PIN cannot be checked offline, so the idle lock waits for a connection. A device that stays
  offline can open the app for 30 days after its last online visit, even if the PIN has changed.
- **The saved list** is written only by the installed app, not by browser tabs. Its posters are fetched from TMDB.

## Needs

HTTPS in production. `http://localhost` also works for development.
