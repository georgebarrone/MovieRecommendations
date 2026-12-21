// Sends the PIN to the server, then reloads into the unlocked site.
(() => {
  const form = document.querySelector("#lock-form");
  const input = document.querySelector("#lock-pin");
  const button = document.querySelector("#lock-button");
  const status = document.querySelector("#lock-status");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const applyMotion = () => window.setPosterWallPaused(isMotionPaused());
  reducedMotion.addEventListener("change", applyMotion);
  applyMotion();
  form.addEventListener("submit", handleUnlock);

  // Follows the background choice saved on the site, then the system setting.
  function isMotionPaused() {
    try {
      const choice = window.localStorage.getItem("need-a-rec-motion");
      return choice ? choice === "paused" : reducedMotion.matches;
    } catch (error) {
      return reducedMotion.matches;
    }
  }

  // Tries the PIN and explains a refusal.
  async function handleUnlock(event) {
    event.preventDefault();

    if (button.disabled) {
      return;
    }

    if (!input.value.trim()) {
      showProblem("Enter the PIN.");
      return;
    }

    button.disabled = true;
    status.textContent = "Checking...";

    try {
      const response = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: input.value })
      });

      if (response.ok) {
        window.location.reload();
        return;
      }

      const data = await response.json().catch(() => ({}));
      showProblem(data.error || "That didn't work. Please try again.");
    } catch (error) {
      showProblem("Could not reach the site. Please try again.");
    }

    button.disabled = false;
  }

  // Shows a message and readies the box for another try.
  function showProblem(message) {
    status.textContent = message;
    input.value = "";
    input.setAttribute("aria-invalid", "true");
    input.focus();
  }
})();
