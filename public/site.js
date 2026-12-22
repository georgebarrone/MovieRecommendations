// Shared by every page: motion control, dialog focus handling, section jumps, and the public contact line.
(() => {
  const MOTION_KEY = "need-a-rec-motion";
  const FOCUS_SETTLE_MS = 80;
  const FOCUSABLE =
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), ' +
    "select:not([disabled]), textarea:not([disabled]), iframe, summary, " +
    '[tabindex]:not([tabindex="-1"])';
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  setUpMotionToggle();
  setUpVisibleArea();
  setUpDialogs();
  setUpSkipLink();
  setUpSectionNav();
  showContactDetails();

  // Reads the saved motion choice, treating blocked storage as no choice.
  function readMotionChoice() {
    try {
      const choice = window.localStorage.getItem(MOTION_KEY);
      return choice === "paused" || choice === "playing" ? choice : "";
    } catch (error) {
      return "";
    }
  }

  // Saves the motion choice when the browser allows storage.
  function saveMotionChoice(choice) {
    try {
      window.localStorage.setItem(MOTION_KEY, choice);
    } catch (error) {
      // The choice still applies to this page view.
    }
  }

  // Wires the button that pauses the poster wall and hides it on pages without a wall.
  function setUpMotionToggle() {
    const toggle = document.querySelector("#motion-toggle");

    if (!toggle) {
      return;
    }

    if (
      !document.querySelector("#poster-wall") ||
      typeof window.setPosterWallPaused !== "function"
    ) {
      toggle.hidden = true;
      return;
    }

    let isPaused = false;

    const apply = (paused) => {
      isPaused = paused;
      window.setPosterWallPaused(paused);
      toggle.textContent = paused ? "Play background" : "Pause background";
    };
    const applySavedOrSystemChoice = () => {
      const choice = readMotionChoice();
      apply(choice ? choice === "paused" : reducedMotion.matches);
    };

    toggle.addEventListener("click", () => {
      apply(!isPaused);
      saveMotionChoice(isPaused ? "paused" : "playing");
    });
    reducedMotion.addEventListener("change", applySavedOrSystemChoice);
    applySavedOrSystemChoice();
  }

  // Keeps focus inside the front dialog and makes everything behind it inert.
  function setUpDialogs() {
    const containers = [];
    const openStack = [];
    const inertElements = new Set();
    let pageOpener = null;

    document.querySelectorAll('[role="dialog"]').forEach((dialog) => {
      registerContainer(dialog.closest('[class*="-modal"]') || dialog);
    });

    // app.js returns focus in the same task that hides a dialog, before any observer can run.
    // Handling the property itself lifts inert in time; the observer covers attribute changes.
    function registerContainer(container) {
      if (containers.includes(container)) {
        return;
      }

      const native = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "hidden");
      containers.push(container);
      guardPageRefresh(container);
      const updateDock = addDock(container);
      updateDock();

      if (native?.get && native?.set) {
        Object.defineProperty(container, "hidden", {
          configurable: true,
          enumerable: true,
          get() {
            return native.get.call(this);
          },
          set(value) {
            native.set.call(this, value);
            syncDialogs();
          }
        });
      }

      new MutationObserver(syncDialogs).observe(container, {
        attributes: true,
        attributeFilter: ["hidden"]
      });
      new MutationObserver(() => {
        updateDock();
        scheduleFocusRescue(container);
      }).observe(container, {
        childList: true,
        subtree: true
      });
    }

    // Updates the open order, the inert background, and focus after any dialog opens or closes.
    function syncDialogs() {
      const previousTop = getTop()?.container;

      if (!previousTop) {
        pageOpener = document.activeElement;
      }

      for (let index = openStack.length - 1; index >= 0; index -= 1) {
        if (openStack[index].container.hasAttribute("hidden")) {
          openStack.splice(index, 1);
        }
      }

      containers.forEach((container) => {
        const isTracked = openStack.some((entry) => entry.container === container);

        if (!container.hasAttribute("hidden") && !isTracked) {
          openStack.push({ container });
        }
      });

      const top = getTop()?.container;

      if (top === previousTop) {
        return;
      }

      updateInertBackground(top);
      document.documentElement.classList.toggle("dialog-open", Boolean(top));
      window.setPosterWallCovered?.(Boolean(top));

      if (top) {
        scheduleFocusRescue(top);
      } else {
        returnFocusToPage(pageOpener);
      }
    }

    // Sends focus back to the control that opened the first dialog when nothing else claimed it.
    function returnFocusToPage(opener) {
      window.setTimeout(() => {
        const isLost = !document.activeElement || document.activeElement === document.body;

        if (!getTop() && isLost && opener?.isConnected) {
          opener.focus();
        }
      }, FOCUS_SETTLE_MS);
    }

    // Returns the most recently opened dialog that is still open.
    function getTop() {
      return openStack[openStack.length - 1];
    }

    // Marks every element outside the front dialog inert, touching only what this script set.
    function updateInertBackground(top) {
      const nextInert = new Set();

      for (let node = top; node && node !== document.body; node = node.parentElement) {
        Array.from(node.parentElement?.children || []).forEach((sibling) => {
          if (sibling !== node && !sibling.matches("script, style, link, .lock-warning")) {
            nextInert.add(sibling);
          }
        });
      }

      inertElements.forEach((element) => {
        if (!nextInert.has(element)) {
          element.inert = false;
          inertElements.delete(element);
        }
      });
      nextInert.forEach((element) => {
        if (!element.inert) {
          element.inert = true;
          inertElements.add(element);
        }
      });
    }

    // Lists the visible, usable controls inside a dialog in tab order.
    function getFocusable(container) {
      return Array.from(container.querySelectorAll(FOCUSABLE)).filter(
        (element) => element.getClientRects().length > 0 && element.tabIndex >= 0
      );
    }

    // Moves focus to the dialog itself when the page left it outside or on a removed control.
    function scheduleFocusRescue(container) {
      window.setTimeout(() => {
        if (getTop()?.container !== container || container.contains(document.activeElement)) {
          return;
        }

        const dialog = container.querySelector('[role="dialog"]') || container;
        dialog.tabIndex = -1;
        dialog.focus({ preventScroll: true });
      }, FOCUS_SETTLE_MS);
    }

    // Wraps Tab and Shift+Tab at the edges of the front dialog.
    document.addEventListener("keydown", (event) => {
      const container = getTop()?.container;

      if (event.key !== "Tab" || !container) {
        return;
      }

      const focusable = getFocusable(container);
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (!first) {
        event.preventDefault();
        return;
      }

      const isInside = focusable.includes(active);

      if (event.shiftKey && (active === first || !isInside)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !container.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    });

    syncDialogs();
  }

  // Stops a pull down at the top of a window from reaching the page, where phones turn it into a reload.
  // Each touch is judged once, and every other direction is left alone so scrolling stays smooth.
  function guardPageRefresh(container) {
    let start = null;
    let isPull = null;

    container.addEventListener(
      "touchstart",
      (event) => {
        const isSingle = event.touches.length === 1 && !isZoomedIn();
        start = isSingle ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
        isPull = null;
      },
      { passive: true }
    );

    container.addEventListener(
      "touchmove",
      (event) => {
        if (!start || event.touches.length > 1) {
          return;
        }

        const across = Math.abs(event.touches[0].clientX - start.x);
        const down = event.touches[0].clientY - start.y;

        if (isPull === null && Math.max(across, Math.abs(down)) >= 4) {
          isPull = down > across && !canScrollUp(event.target, container);
        }

        if (isPull && down > 0 && event.cancelable) {
          event.preventDefault();
        }
      },
      { passive: false }
    );
  }

  // Checks every scrolling area from the finger out to the window for content above.
  function canScrollUp(target, container) {
    for (let node = target; node; node = node === container ? null : node.parentElement) {
      if (node.scrollTop > 0 && /auto|scroll/.test(window.getComputedStyle(node).overflowY)) {
        return true;
      }
    }

    return false;
  }

  function isZoomedIn() {
    return window.visualViewport?.scale > 1.01;
  }

  // Keeps phone windows on the visible part of the screen. iOS can leave them too high after its
  // keyboard closes, which hides the title and shows the page underneath.
  function setUpVisibleArea() {
    const view = window.visualViewport;
    const root = document.documentElement;

    if (!view) {
      return;
    }

    const isTyping = () => Boolean(document.activeElement?.matches("input, textarea"));
    const sync = () => {
      if (isZoomedIn()) {
        root.style.removeProperty("--view-top");
        root.style.removeProperty("--view-height");
        return;
      }

      root.style.setProperty("--view-top", `${Math.max(0, view.offsetTop)}px`);
      root.style.setProperty("--view-height", `${view.height}px`);
      root.classList.toggle("keyboard-open", isTyping() && root.clientHeight - view.height > 120);
    };

    view.addEventListener("scroll", sync);
    view.addEventListener("resize", () => {
      sync();

      if (root.classList.contains("keyboard-open")) {
        document.activeElement.scrollIntoView({ block: "nearest" });
      }
    });
    // Scrolling to the current spot makes iOS place fixed windows afresh once the keyboard has gone.
    document.addEventListener("focusout", () => {
      window.setTimeout(() => {
        if (!isTyping() && !isZoomedIn() && view.offsetTop > 0) {
          window.scrollTo(window.scrollX, window.scrollY);
        }

        sync();
      }, 300);
    });
    sync();
  }

  // Adds a bar with large Back and Close buttons to a window. Only phones show it, at the bottom edge.
  function addDock(container) {
    const close = container.querySelector(
      ".movie-search-close, .related-results-close, .account-close, .library-close"
    );

    if (!close) {
      return () => {};
    }

    const dock = document.createElement("div");
    dock.className = "window-dock";
    const back = createDockButton("Back", () => container.querySelector(".related-results-back")?.click());
    back.hidden = true;
    dock.append(back, createDockButton("Close", () => close.click()));
    (container.querySelector('[role="dialog"]') || container).append(dock);

    return () => {
      back.hidden = !container.querySelector(".related-results-back");
    };
  }

  function createDockButton(label, onClick) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", onClick);
    return button;
  }

  // Sends the skip link to whichever main view is showing, since the home view can be hidden.
  function setUpSkipLink() {
    const skipLink = document.querySelector(".skip-link");

    skipLink?.addEventListener("click", (event) => {
      const target = [document.querySelector("#main-content"), ...document.querySelectorAll("main")]
        .find((element) => element && element.getClientRects().length > 0);

      if (!target) {
        return;
      }

      event.preventDefault();
      target.tabIndex = -1;
      target.focus();
    });
  }

  // Glides to a section only for its nav links and only when motion is welcome.
  function setUpSectionNav() {
    document.querySelector("#site-nav")?.addEventListener("click", (event) => {
      const isSectionLink = event.target.closest('a[href^="#"]') && !event.defaultPrevented;

      if (!isSectionLink || reducedMotion.matches) {
        return;
      }

      const root = document.documentElement;
      root.style.scrollBehavior = "smooth";
      window.setTimeout(() => {
        root.style.scrollBehavior = "";
      }, 200);
    });
  }

  // Replaces the "coming soon" line with a contact link once the owner has set an address.
  async function showContactDetails() {
    const lines = document.querySelectorAll("[data-contact]");

    if (!lines.length) {
      return;
    }

    try {
      const response = await fetch("/api/site-config");
      const { contactEmail } = response.ok ? await response.json() : {};
      const email = String(contactEmail || "").trim();

      if (!/^[^\s@?&]+@[^\s@?&]+\.[^\s@?&]+$/.test(email)) {
        return;
      }

      lines.forEach((line) => {
        const link = document.createElement("a");
        link.href = `mailto:${email}`;
        link.textContent = email;
        line.replaceChildren("Email us at ", link, ".");
      });
    } catch (error) {
      // The honest "coming soon" line already in the page stays in place.
    }
  }
})();
