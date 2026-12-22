// Brings the PIN page back after a quiet spell. The server keeps the same clock, so closing the page does not avoid it.
(() => {
  const ACTIVE_KEY = "need-a-rec-active";
  const PING_MS = 30 * 1000;
  const WARNING_MS = 20 * 1000;
  const RETRY_MS = 20 * 1000;
  const MAX_BUSY_MS = 60 * 60 * 1000;
  let idleMs = 0;
  let lastTouch = Date.now();
  let lastActive = lastTouch;
  let lastPing = 0;
  let retryAt = 0;
  let isLocking = false;
  let pointerSpot = "";

  const warning = document.createElement("p");
  warning.className = "offline-bar lock-warning";
  warning.setAttribute("role", "status");
  document.body.append(warning);

  ["pointerdown", "touchmove", "wheel", "keydown", "input"].forEach((name) => {
    window.addEventListener(name, handleActivity, { capture: true, passive: true });
  });
  window.addEventListener("pointermove", handlePointerMove, { capture: true, passive: true });
  window.addEventListener("pageshow", check);
  window.addEventListener("online", ping);
  document.addEventListener("visibilitychange", check);
  saveActivity(lastTouch);
  ping();
  window.setInterval(check, 1000);

  // Browsers report moves when the page shifts under a still mouse, so only a new position counts.
  function handlePointerMove(event) {
    const spot = `${event.screenX},${event.screenY}`;

    if (spot !== pointerSpot) {
      pointerSpot = spot;
      handleActivity();
    }
  }

  // Notes a sign of life, unless the time had already run out while the device slept.
  function handleActivity() {
    if (isExpired()) {
      check();
      return;
    }

    lastTouch = Date.now();
    saveActivity(lastTouch);

    if (warning.textContent) {
      check();
    }
  }

  // Shares the time with other tabs, so using one keeps them all unlocked.
  function saveActivity(time) {
    lastActive = time;

    try {
      window.localStorage.setItem(ACTIVE_KEY, String(time));
    } catch (error) {
      // Each tab then keeps its own time.
    }
  }

  function readActivity() {
    try {
      return Math.max(lastActive, Number(window.localStorage.getItem(ACTIVE_KEY)) || 0);
    } catch (error) {
      return lastActive;
    }
  }

  function isExpired() {
    return idleMs > 0 && Date.now() - readActivity() >= idleMs;
  }

  // Watching a video or copying down recovery codes is use too, though neither touches the page.
  function isBusy() {
    const codes = document.querySelector("#recovery-codes-modal");
    return (
      !document.hidden &&
      Date.now() - lastTouch < MAX_BUSY_MS &&
      (document.activeElement?.tagName === "IFRAME" || Boolean(codes && !codes.hidden))
    );
  }

  // Runs every second: locks, warns, or tells the server about recent use.
  function check() {
    if (isLocking || !idleMs) {
      return;
    }

    if (isExpired()) {
      lock();
      return;
    }

    if (isBusy()) {
      saveActivity(Date.now());
    }

    const remaining = idleMs - (Date.now() - readActivity());
    const text =
      remaining <= WARNING_MS && navigator.onLine ? "Locking soon. Tap or press a key to stay." : "";

    if (warning.textContent !== text) {
      warning.textContent = text;
    }

    if (lastActive > lastPing && Date.now() - lastPing >= PING_MS) {
      ping();
    }
  }

  // Extends the unlock on the server and learns how long a quiet spell may last.
  async function ping() {
    lastPing = Date.now();

    try {
      const response = await post("/api/activity");
      const data = await response.json();

      if (response.ok) {
        idleMs = data.idleSeconds * 1000;
      } else if (data.code === "site-locked") {
        showPinPage();
      }
    } catch (error) {
      // Offline there is no PIN check, so the page stays as it is until the connection returns.
    }
  }

  // Ends the unlock, then loads the PIN page. Without a connection nobody could enter the PIN, so it waits.
  async function lock() {
    if (!navigator.onLine || Date.now() < retryAt) {
      return;
    }

    isLocking = true;
    document.documentElement.classList.add("is-locking");

    try {
      await post("/api/lock");
      showPinPage();
    } catch (error) {
      isLocking = false;
      retryAt = Date.now() + RETRY_MS;
      document.documentElement.classList.remove("is-locking");
    }
  }

  function showPinPage() {
    isLocking = true;
    document.documentElement.classList.add("is-locking");
    window.location.reload();
  }

  function post(url) {
    return fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}"
    });
  }
})();
