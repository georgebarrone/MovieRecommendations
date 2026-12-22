// Keeps an unlocked copy of the app for offline use. The server replaces the build stamp on every change.
const BUILD = "__BUILD__";
const SHELL_CACHE = `need-a-rec-shell-${BUILD}`;
const STATUS_CACHE = "need-a-rec-status";
const POSTER_CACHE = "need-a-rec-posters";
const CACHE_PREFIX = "need-a-rec-";
const CHECKED_KEY = "/__last-checked";
const OFFLINE_DAYS = 30;
const PAGE_TIMEOUT_MS = 6000;
const MAX_POSTERS = 100;
const POSTER_ORIGIN = "https://image.tmdb.org";
const SAVED_POSTER_PATH = "/__saved-poster";

const PAGES = ["/", "/privacy", "/accessibility"];
const VERSIONED_FILES = [
  "/styles.css",
  "/features.css",
  "/site.css",
  "/poster-wall.js",
  "/pwa.js",
  "/app.js",
  "/site.js",
  "/idle-lock.js"
].map((file) => `${file}?v=${BUILD}`);
const OTHER_FILES = [
  "/favicon.ico",
  "/fonts/Limelight-1XzM.ttf",
  "/fonts/Courier%20Prime.ttf",
  "/assets/favicon.png",
  "/assets/google-logo.svg",
  "/assets/letterboxd-logo.png",
  "/assets/tmdb-logo.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(saveShell().then(() => self.skipWaiting()));
});

// Every page names its own versioned files, so taking over an open page cannot mix two builds.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(`${CACHE_PREFIX}shell-`) && name !== SHELL_CACHE)
          .map((name) => caches.delete(name))
      );
      await self.registration.navigationPreload?.enable();
      await self.clients.claim();
    })()
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "check-shell") {
    event.waitUntil(restoreShell());
  } else if (event.data?.type === "save-posters") {
    event.waitUntil(savePosters(event.data.urls));
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (request.method !== "GET") {
    return;
  }

  // Live posters go straight to TMDB. Only the saved watch list asks for saved ones, at this address.
  if (url.origin === self.location.origin && url.pathname === SAVED_POSTER_PATH) {
    event.respondWith(findSavedPoster(url.searchParams.get("url") || ""));
    return;
  }

  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) {
    return;
  }

  if (request.mode === "navigate") {
    const fromNetwork = loadPage(event);
    event.waitUntil(fromNetwork.catch(() => {}));
    event.respondWith(answerPage(url.pathname, fromNetwork));
    return;
  }

  event.respondWith(
    caches
      .match(request, { cacheName: SHELL_CACHE })
      .then((saved) => saved || fetch(request))
  );
});

// Loads a page from the server and notes whether this browser is still allowed in.
async function loadPage(event) {
  const response = (await event.preloadResponse) || (await fetch(event.request));

  // A quiet spell only asks for the PIN again. A changed PIN or a long absence also clears this device.
  if (response.headers.has("X-Site-Locked")) {
    if (response.headers.get("X-Site-Locked") !== "idle") {
      await forgetEverything();
    }
  } else if (response.ok) {
    await markChecked();
  }

  return response;
}

// Prefers the server so the PIN is always checked, then falls back to the saved copy.
async function answerPage(pathname, fromNetwork) {
  const saved = await findSavedPage(pathname);

  if (!saved) {
    return fromNetwork.catch(createOfflinePage);
  }

  const timeout = new Promise((resolve) => {
    setTimeout(resolve, PAGE_TIMEOUT_MS, null);
  });
  const response = await Promise.race([fromNetwork.catch(() => null), timeout]);
  const isHostDown = response && [502, 503, 504].includes(response.status);
  return response && !isHostDown ? response : saved;
}

// Finds the saved page, unless the server has not confirmed this browser for as long as an unlock lasts.
async function findSavedPage(pathname) {
  const checked = await caches.match(CHECKED_KEY, { cacheName: STATUS_CACHE });
  const age = Date.now() - Number(checked ? await checked.text() : 0);

  if (!(age < OFFLINE_DAYS * 24 * 60 * 60 * 1000)) {
    return undefined;
  }

  return caches.match(pathname, { cacheName: SHELL_CACHE });
}

// Saves every app file, stopping if the site turns out to be locked.
async function saveShell() {
  const files = [...PAGES, ...VERSIONED_FILES, ...OTHER_FILES];
  const responses = await Promise.all(
    files.map((file) => fetch(file, { cache: "no-cache", credentials: "same-origin" }))
  );

  if (responses.some((response) => !response.ok || response.headers.has("X-Site-Locked"))) {
    throw new Error("The app could not be saved for offline use.");
  }

  const cache = await caches.open(SHELL_CACHE);
  await Promise.all(files.map((file, index) => cache.put(file, responses[index])));
  await markChecked();
}

// Puts the app files back after a lock cleared them and the PIN was entered again.
async function restoreShell() {
  if (!(await caches.match("/", { cacheName: SHELL_CACHE }))) {
    await saveShell();
  }
}

async function markChecked() {
  const cache = await caches.open(STATUS_CACHE);
  await cache.put(CHECKED_KEY, new Response(String(Date.now())));
}

// Removes the app files, saved lists, and posters from this device.
async function forgetEverything() {
  const names = await caches.keys();
  await Promise.all(
    names.filter((name) => name.startsWith(CACHE_PREFIX)).map((name) => caches.delete(name))
  );
}

// Keeps artwork for the saved list only, dropping posters that have left it.
async function savePosters(urls) {
  const wanted = (Array.isArray(urls) ? urls : [])
    .filter((url) => String(url).startsWith(`${POSTER_ORIGIN}/`))
    .slice(0, MAX_POSTERS);
  const cache = await caches.open(POSTER_CACHE);
  const savedUrls = (await cache.keys()).map((request) => request.url);
  await Promise.all(
    savedUrls.filter((url) => !wanted.includes(url)).map((url) => cache.delete(url))
  );

  for (const url of wanted.filter((item) => !savedUrls.includes(item))) {
    try {
      const response = await fetch(url, { mode: "cors", credentials: "omit" });

      if (response.ok) {
        await cache.put(url, response);
      }
    } catch (error) {
      // A missing poster shows as "No art" offline.
    }
  }
}

async function findSavedPoster(url) {
  const saved = await caches.match(url, { cacheName: POSTER_CACHE });
  return saved || Response.error();
}

// Covers the rare visit with no connection and nothing saved.
function createOfflinePage() {
  return new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<meta name="color-scheme" content="dark"><title>Offline</title>' +
      "<h1>You're offline</h1><p>Connect to the internet, then reload this page.</p></html>",
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
  );
}
