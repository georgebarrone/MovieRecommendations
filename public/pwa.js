// Installing, working offline, and the saved copy of the watch list. Loaded before app.js, which calls into it.
const SAVED_CACHE = "need-a-rec-saved";
const POSTER_CACHE = "need-a-rec-posters";
const SAVED_LIBRARY_KEY = "/__saved-library";
const installButton = document.querySelector("#install-button");
const installModal = document.querySelector("#install-modal");
const installClose = document.querySelector("#install-close");
const offlineBar = document.querySelector("#offline-bar");
const RETRY_MS = 20000;
let installPrompt = null;
let isServerReachable = true;
let retryTimer = null;

// Tells whether the site was opened from its own icon instead of a browser tab.
function isInstalledApp() {
  return window.navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}

// iPhones and iPads never offer an install prompt, and newer iPads call themselves Macs.
function isAppleTouchDevice() {
  const { userAgent, maxTouchPoints } = window.navigator;
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

function renderInstallButton() {
  installButton.hidden = isInstalledApp() || !(installPrompt || isAppleTouchDevice());
}

// Shows the browser's own prompt, or the manual steps where there is none.
async function handleInstallClick() {
  if (!installPrompt) {
    installModal.hidden = false;
    document.body.classList.add("install-open");
    installClose.focus();
    return;
  }

  const prompt = installPrompt;
  installPrompt = null;
  await prompt.prompt();
  renderInstallButton();
}

function closeInstallHelp() {
  installModal.hidden = true;
  document.body.classList.remove("install-open");
  installButton.focus();
}

// Says when the server is out of reach. The browser's own online flag misses weak and captive Wi-Fi.
function renderConnection() {
  const isOffline = !window.navigator.onLine;
  const isCutOff = isOffline || !isServerReachable;
  const text = !isCutOff
    ? ""
    : `${isOffline ? "You're offline." : "We can't reach the site."} Suggestions, search, and chat need a connection.`;

  if (offlineBar.textContent !== text) {
    offlineBar.textContent = text;
  }

  document.body.classList.toggle("is-offline", isCutOff);
}

// Records whether the last account check got through, and keeps trying until one does.
function setServerReachable(isReachable) {
  isServerReachable = isReachable;
  window.clearTimeout(retryTimer);
  retryTimer = isReachable ? null : window.setTimeout(() => handleReconnect(), RETRY_MS);
  renderConnection();
}

// Points at a poster kept by the service worker for the saved list.
function getSavedPosterUrl(posterUrl) {
  return posterUrl ? `/__saved-poster?url=${encodeURIComponent(posterUrl)}` : "";
}

// Reads the watch list and history last saved on this device.
async function readSavedLibrary() {
  try {
    const cache = await window.caches.open(SAVED_CACHE);
    const response = await cache.match(SAVED_LIBRARY_KEY);
    return response ? await response.json() : null;
  } catch (error) {
    return null;
  }
}

// Saves the lists for offline reading and asks the service worker to keep their posters.
async function writeSavedLibrary(library) {
  try {
    const cache = await window.caches.open(SAVED_CACHE);
    await cache.put(SAVED_LIBRARY_KEY, new Response(JSON.stringify(library)));
    const registration = await window.navigator.serviceWorker.ready;
    registration.active.postMessage({
      type: "save-posters",
      urls: [...library.queue, ...library.history].map((movie) => movie.posterUrl).filter(Boolean)
    });
  } catch (error) {
    // Offline reading is a bonus, so a full or blocked store changes nothing else.
  }
}

// Removes everything saved from the account, on logout or when someone else signs in.
async function clearSavedLibrary() {
  try {
    await Promise.all([window.caches.delete(SAVED_CACHE), window.caches.delete(POSTER_CACHE)]);
  } catch (error) {
    // Browsers without this storage never saved anything.
  }
}

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event;
  renderInstallButton();
});
window.addEventListener("appinstalled", () => {
  installPrompt = null;
  installButton.hidden = true;
});
installButton.addEventListener("click", handleInstallClick);
installClose.addEventListener("click", closeInstallHelp);
window.addEventListener("online", renderConnection);
window.addEventListener("offline", renderConnection);
renderInstallButton();
renderConnection();

// Registration waits for the page to finish, so saving the app never slows the first visit.
if ("serviceWorker" in window.navigator) {
  window.addEventListener("load", async () => {
    try {
      await window.navigator.serviceWorker.register("/sw.js");
      const registration = await window.navigator.serviceWorker.ready;
      registration.active.postMessage({ type: "check-shell" });
    } catch (error) {
      // The site works the same without offline support.
    }
  });
}
