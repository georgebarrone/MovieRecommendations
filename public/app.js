// DOM references are cached once so the interaction code can update the same controls consistently.
const form = document.querySelector("#chat-form");
const input = document.querySelector("#message-input");
const messagesEl = document.querySelector("#messages");
const statusPill = document.querySelector("#status-pill");
const homeView = document.querySelector("#home-view");
const siteNotice = document.querySelector("#site-notice");
const siteNoticeText = document.querySelector("#site-notice-text");
const siteNoticeAction = document.querySelector("#site-notice-action");
const siteNoticeDismiss = document.querySelector("#site-notice-dismiss");
const movieSearchModal = document.querySelector("#movie-search-modal");
const movieSearchClose = document.querySelector("#movie-search-close");
const movieSearchTitle = document.querySelector("#movie-search-title");
const movieSearchInput = document.querySelector("#movie-search-input");
const movieResultsEl = document.querySelector("#movie-results");
const movieSearchStatus = document.querySelector("#movie-search-status");
const posterGrid = document.querySelector("#poster-grid");
const moodStatus = document.querySelector("#mood-status");
const pickSearchButton = document.querySelector("#pick-search-button");
const pickResultsButton = document.querySelector("#pick-results-button");
const surpriseButton = document.querySelector("#surprise-button");
const filterToggle = document.querySelector("#filter-toggle");
const filterSummary = document.querySelector("#filter-summary");
const filterClear = document.querySelector("#filter-clear");
const filterFields = document.querySelector("#filter-fields");
const filterRuntime = document.querySelector("#filter-runtime");
const filterDecade = document.querySelector("#filter-decade");
const filterProviders = document.querySelector("#filter-providers");
const filterHidden = document.querySelector("#filter-hidden");
const filterHiddenText = document.querySelector("#filter-hidden-text");
const filterHiddenReset = document.querySelector("#filter-hidden-reset");
const searchFilterNote = document.querySelector("#search-filter-note");
const genreActorForm = document.querySelector("#genre-actor-form");
const genreActorInput = document.querySelector("#genre-actor-input");
const genreChips = document.querySelector("#genre-chips");
const tasteMovieSearchInput = document.querySelector("#taste-movie-search-input");
const tasteMovieResults = document.querySelector("#taste-movie-results");
const tasteTunerSelection = document.querySelector("#taste-tuner-selection");
const tasteTunerPoster = document.querySelector("#taste-tuner-poster");
const tasteTunerMovieTitle = document.querySelector("#taste-tuner-movie-title");
const tasteTunerMovieOverview = document.querySelector("#taste-tuner-movie-overview");
const tasteLikedButton = document.querySelector("#taste-liked-button");
const tasteDislikedButton = document.querySelector("#taste-disliked-button");
const tasteTunerStatus = document.querySelector("#taste-tuner-status");
const relatedResultsModal = document.querySelector("#related-results-modal");
const relatedResultsClose = document.querySelector("#related-results-close");
const relatedResultsTitle = document.querySelector("#related-results-title");
const relatedResultsStatus = document.querySelector("#related-results-status");
const relatedResultsTools = document.querySelector("#related-results-tools");
const relatedResultsGrid = document.querySelector("#related-results-grid");
const accountButton = document.querySelector("#account-button");
const accountModal = document.querySelector("#account-modal");
const accountClose = document.querySelector("#account-close");
const accountTitle = document.querySelector("#account-title");
const accountSignedOut = document.querySelector("#account-signed-out");
const accountSignedIn = document.querySelector("#account-signed-in");
const accountGreeting = document.querySelector("#account-greeting");
const accountForm = document.querySelector("#account-form");
const accountAuthPanel = document.querySelector("#account-auth-panel");
const accountUsername = document.querySelector("#account-username");
const accountDisplayName = document.querySelector("#account-display-name");
const accountPassword = document.querySelector("#account-password");
const accountInvite = document.querySelector("#account-invite");
const accountInviteLabel = document.querySelector("#account-invite-label");
const accountInviteCode = document.querySelector("#account-invite-code");
const accountSubmit = document.querySelector("#account-submit");
const accountStatus = document.querySelector("#account-status");
const accountProfileStatus = document.querySelector("#account-profile-status");
const accountLogoutButton = document.querySelector("#account-logout-button");
const accountTabs = document.querySelector("#account-tabs");
const forgotPasswordButton = document.querySelector("#forgot-password-button");
const resetForm = document.querySelector("#reset-form");
const resetUsername = document.querySelector("#reset-username");
const resetCode = document.querySelector("#reset-code");
const resetPassword = document.querySelector("#reset-password");
const resetSubmit = document.querySelector("#reset-submit");
const resetBackButton = document.querySelector("#reset-back-button");
const googleSignin = document.querySelector("#google-signin");
const googleButton = document.querySelector("#google-button");
const accountMenu = document.querySelector("#account-menu");
const accountMenuTaste = document.querySelector("#account-menu-taste");
const accountMenuWatchlist = document.querySelector("#account-menu-watchlist");
const accountMenuData = document.querySelector("#account-menu-data");
const accountMenuLogout = document.querySelector("#account-menu-logout");
const accountMenuItems = Array.from(accountMenu.querySelectorAll("[role=menuitem]"));
const accountModeButtons = Array.from(document.querySelectorAll("[data-auth-mode]"));
const accountRegisterOnlyFields = Array.from(
  document.querySelectorAll("[data-register-only]")
);
const accountDataModal = document.querySelector("#account-data-modal");
const accountDataClose = document.querySelector("#account-data-close");
const accountDataStatus = document.querySelector("#account-data-status");
const signinPasswordText = document.querySelector("#signin-password-text");
const signinGoogleRow = document.querySelector("#signin-google-row");
const signinGoogleText = document.querySelector("#signin-google-text");
const googleLinkButton = document.querySelector("#google-link-button");
const mergeHint = document.querySelector("#merge-hint");
const mergePanel = document.querySelector("#merge-panel");
const mergeWarning = document.querySelector("#merge-warning");
const mergeYes = document.querySelector("#merge-yes");
const mergeNo = document.querySelector("#merge-no");
const passwordButton = document.querySelector("#password-button");
const passwordPanel = document.querySelector("#password-panel");
const passwordReauth = document.querySelector("#password-reauth");
const passwordReauthButton = document.querySelector("#password-reauth-button");
const passwordFields = document.querySelector("#password-fields");
const passwordUsername = document.querySelector("#password-username");
const currentPasswordField = document.querySelector("#current-password-field");
const currentPassword = document.querySelector("#current-password");
const newPassword = document.querySelector("#new-password");
const passwordCancel = document.querySelector("#password-cancel");
const recoveryText = document.querySelector("#recovery-text");
const recoveryButton = document.querySelector("#recovery-button");
const recoveryPanel = document.querySelector("#recovery-panel");
const recoveryUsername = document.querySelector("#recovery-username");
const recoveryPassword = document.querySelector("#recovery-password");
const recoveryCancel = document.querySelector("#recovery-cancel");
const accountExportButton = document.querySelector("#account-export-button");
const clearTasteButton = document.querySelector("#clear-taste-button");
const clearTasteConfirm = document.querySelector("#clear-taste-confirm");
const clearTasteYes = document.querySelector("#clear-taste-yes");
const clearTasteNo = document.querySelector("#clear-taste-no");
const deleteAccountButton = document.querySelector("#delete-account-button");
const deleteAccountForm = document.querySelector("#delete-account-form");
const deleteReauth = document.querySelector("#delete-reauth");
const deleteReauthButton = document.querySelector("#delete-reauth-button");
const deleteFields = document.querySelector("#delete-fields");
const deleteAccountYes = document.querySelector("#delete-account-yes");
const deleteUsername = document.querySelector("#delete-username");
const deleteUsernameLabel = document.querySelector("#delete-username-label");
const deletePasswordField = document.querySelector("#delete-password-field");
const deletePassword = document.querySelector("#delete-password");
const deleteAccountNo = document.querySelector("#delete-account-no");
const consentModal = document.querySelector("#consent-modal");
const consentTitle = document.querySelector("#consent-title");
const consentAgree = document.querySelector("#consent-agree");
const consentDecline = document.querySelector("#consent-decline");
const recoveryCodesModal = document.querySelector("#recovery-codes-modal");
const recoveryCodesTitle = document.querySelector("#recovery-codes-title");
const recoveryCodesIntro = document.querySelector("#recovery-codes-intro");
const recoveryCodeList = document.querySelector("#recovery-code-list");
const recoveryCopy = document.querySelector("#recovery-copy");
const recoveryDownload = document.querySelector("#recovery-download");
const recoverySaved = document.querySelector("#recovery-saved");
const recoveryCodesStatus = document.querySelector("#recovery-codes-status");
const recoveryDone = document.querySelector("#recovery-done");
const wantWatchButton = document.querySelector("#want-watch-button");
const siteNavWatchlist = document.querySelector("#site-nav-watchlist");
const watchlistPage = document.querySelector("#watchlist-page");
const watchlistTitle = document.querySelector("#watchlist-title");
const watchlistBack = document.querySelector("#watchlist-back");
const watchlistStatus = document.querySelector("#watchlist-status");
const watchlistGrid = document.querySelector("#watchlist-grid");
const watchlistPanel = document.querySelector("#watchlist-panel");
const watchlistFilter = document.querySelector("#watchlist-filter");
const watchlistSort = document.querySelector("#watchlist-sort");
const watchlistPickButton = document.querySelector("#watchlist-pick-button");
const watchlistPick = document.querySelector("#watchlist-pick");
const watchlistTabs = Array.from(document.querySelectorAll("[data-watchlist-view]"));
const tasteProfileModal = document.querySelector("#taste-profile-modal");
const tasteProfileClose = document.querySelector("#taste-profile-close");
const tasteProfileStatus = document.querySelector("#taste-profile-status");
const tasteProfileLikes = document.querySelector("#taste-profile-likes");
const tasteProfileDislikes = document.querySelector("#taste-profile-dislikes");
const tasteProfileHidden = document.querySelector("#taste-profile-hidden");
const movieFeedbackModal = document.querySelector("#movie-feedback-modal");
const movieFeedbackClose = document.querySelector("#movie-feedback-close");
const movieFeedbackTitle = document.querySelector("#movie-feedback-title");
const movieFeedbackBody = document.querySelector("#movie-feedback-body");
const movieFeedbackRating = document.querySelector("#movie-feedback-rating");
const movieLikedButton = document.querySelector("#movie-liked-button");
const movieDislikedButton = document.querySelector("#movie-disliked-button");
const movieWatchedButton = document.querySelector("#movie-watched-button");
const movieRequeueButton = document.querySelector("#movie-requeue-button");
const movieFeedbackStatus = document.querySelector("#movie-feedback-status");

// Core UI state tracks the current chat, selected poster picks, and poster-wall animation settings.
const conversation = [];
const selectedMovies = Array(4).fill(null);

// Filter choices use TMDB's US provider ids; Paramount+ is split across two plans there.
const FILTERS_STORAGE_KEY = "need-a-rec-filters";
const HIDDEN_STORAGE_KEY = "need-a-rec-hidden";
const CONSENT_STORAGE_KEY = "need-a-rec-consent";
const CONSENT_VERSION = "2026-12-21";
// These two last only as long as the browser tab and never hold codes or passwords.
const REAUTH_STEP_KEY = "need-a-rec-reauth-step";
const CODES_PROMPT_KEY = "need-a-rec-codes-prompt";

// Picks and open results are kept for this tab, so a reload or a lock does not lose them.
const VIEW_KEY = "need-a-rec-view";
const VIEW_MAX_AGE_MS = 60 * 60 * 1000;
let viewSaveTimer = null;
const MIN_PASSWORD_LENGTH = 8;
const HIDDEN_STORAGE_LIMIT = 200;
const FEEDBACK_FETCH_LIMIT = 200;
const RATING_SAVE_DELAY = 500;
const RUNTIME_LABELS = new Map([
  [90, "Under 90 minutes"],
  [120, "Under 2 hours"],
  [150, "Under 2.5 hours"]
]);
const DECADES = [2020, 2010, 2000, 1990, 1980, 1970, 1960, 1950, 1940, 1930];
const STREAMING_SERVICES = [
  { key: "netflix", name: "Netflix", ids: [8] },
  { key: "prime", name: "Prime Video", ids: [9] },
  { key: "disney", name: "Disney+", ids: [337] },
  { key: "hulu", name: "Hulu", ids: [15] },
  { key: "hbo", name: "HBO Max", ids: [1899] },
  { key: "apple", name: "Apple TV", ids: [350] },
  { key: "paramount", name: "Paramount+", ids: [2303, 2616] },
  { key: "peacock", name: "Peacock", ids: [386] },
  { key: "mgm", name: "MGM+", ids: [34] },
  { key: "starz", name: "Starz", ids: [43] }
];
const HISTORY_STATUS_LABELS = {
  liked: "Liked",
  disliked: "Didn't like",
  watched: "Watched"
};

// Google sign-in returns one of these codes, which map to plain messages.
const AUTH_RESULT_MESSAGES = {
  "google-ok": "You're signed in with Google.",
  "google-linked": "Google is linked. You can now use it to sign in.",
  "google-cancelled": "Google sign-in was cancelled. Nothing changed.",
  "google-invite-required":
    "New accounts need an invite code. Enter yours, then choose Continue with Google again.",
  "google-already-linked":
    "That Google account is already linked to a different account here. Sign in with that one, or choose another Google account.",
  "google-merge-available":
    "That Google account belongs to another account here. You can merge it into this one below.",
  "google-reauth": "Google confirmed it's you. Finish within 5 minutes.",
  "google-failed": "Google sign-in didn't work. Please try again."
};

// Every window with the function that closes it, frontmost first.
const LAYERED_MODALS = [
  [installModal, closeInstallHelp],
  [consentModal, closeConsent],
  [recoveryCodesModal, closeRecoveryCodes],
  [movieFeedbackModal, closeMovieFeedbackModal],
  [accountModal, closeAccountModal],
  [accountDataModal, closeAccountData],
  [tasteProfileModal, closeTasteProfile],
  [relatedResultsModal, closeRelatedResults],
  [movieSearchModal, closeMoviePicker]
];

// Mutable interaction state coordinates modals, loading flags, cached results, auth state, and saved movie selections.
let activeSlotIndex = -1;
let searchResults = [];
let highlightedResult = -1;
let searchTimer = null;
let searchController = null;
let tasteSearchResults = [];
let tasteHighlightedResult = -1;
let tasteSearchTimer = null;
let tasteSearchController = null;
let selectedTasteMovie = null;
let isChatLoading = false;
let isRelatedLoading = false;
let relatedController = null;
let relatedResultsReturnFocus = genreActorInput;
let relatedHistory = [];
let selectedRelatedMovie = null;
let lastRelatedResultsData = null;
let lastRelatedRequest = null;
let lastHiddenMovie = null;
const sessionHiddenIds = new Set();
let lastPickRecommendationsData = null;
let lastPickRecommendationKey = "";
let activeFilters = readStoredFilters();
const surpriseSeenIds = new Set();
let accountMode = "login";
let accountReturnFocus = accountButton;
let accountDataReturnFocus = accountButton;
let siteConfig = {
  googleEnabled: false,
  inviteRequired: null
};
let authState = {
  authConfigured: null,
  user: null
};
let isAuthLoading = false;
let isAccountDataLoading = false;
let isReauthConfirmed = false;
let shownRecoveryCodes = [];
let recoveryCodesReturnFocus = accountButton;
let hasSessionConsent = false;
let consentAction = null;
let consentReturnFocus = null;
let isRecoveryPromptShown = false;
let isFeedbackLoading = false;
let watchlistReturnFocus = accountButton;
let watchlistView = "queue";
let watchlistMovies = [];
let watchlistLoadId = 0;
let isShowingSavedCopy = false;
let librarySaveTimer = null;
let watchlistFilterTimer = null;
let watchlistPickedIds = new Set();
let tasteProfileReturnFocus = accountButton;
let movieFeedbackReturnFocus = null;
let selectedWatchlistMovie = null;
let dialogRating = null;
let ratingGroupCount = 0;
let backStepDepth = readBackStepDepth();
let backStepHref = window.location.href;
const ratingTimers = new Map();

// Chat form submission sends non-empty text through the main chat request flow.
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text || isChatLoading) {
    return;
  }

  if (!hasConsent()) {
    openConsent(() => form.requestSubmit(), input);
    return;
  }

  input.value = "";
  input.focus();
  sendChatMessage(text);
});

// Enter submits the composer while Shift+Enter keeps textarea line breaks available.
input.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    form.requestSubmit();
  }
});

relatedResultsModal.addEventListener("scroll", scheduleViewSave, { passive: true });

// Poster slot clicks either open the picker for an empty slot or remove an existing pick.
posterGrid.addEventListener("click", (event) => {
  const addButton = event.target.closest("[data-add-movie-slot]");
  const removeButton = event.target.closest("[data-remove-movie-slot]");

  if (addButton) {
    openMoviePicker(Number(addButton.dataset.addMovieSlot));
    return;
  }

  if (removeButton) {
    const slotIndex = Number(removeButton.dataset.removeMovieSlot);
    const movie = selectedMovies[slotIndex];
    selectedMovies[slotIndex] = null;
    renderPosterSlots();
    focusPosterSlot(slotIndex);
    moodStatus.textContent = `Removed ${formatMovieTitle(movie)}.`;
  }
});

// Movie search input is debounced so TMDB is queried only after the user pauses typing.
movieSearchInput.addEventListener("input", () => {
  const query = movieSearchInput.value.trim();

  window.clearTimeout(searchTimer);

  if (query.length < 2) {
    if (searchController) {
      searchController.abort();
    }
    setMovieStatus("");
    closeResults();
    return;
  }

  searchTimer = window.setTimeout(() => {
    searchMovies(query);
  }, 220);
});

// Keyboard handling keeps the movie search popover accessible with escape, arrows, and enter.
movieSearchInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    if (movieResultsEl.hidden) {
      closeMoviePicker();
    } else {
      closeResults();
    }
    return;
  }

  if (movieResultsEl.hidden || searchResults.length === 0) {
    return;
  }

  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    highlightedResult = getNextOptionIndex(
      highlightedResult,
      event.key === "ArrowDown" ? 1 : -1,
      searchResults.length
    );
    highlightMovieOption(movieSearchInput, movieResultsEl, highlightedResult);
  }

  if (event.key === "Enter" && highlightedResult >= 0) {
    event.preventDefault();
    addSelectedMovie(searchResults[highlightedResult]);
  }
});

// The inline taste tuner uses its own debounced title search so it can stay independent of poster picks.
tasteMovieSearchInput.addEventListener("input", () => {
  const query = tasteMovieSearchInput.value.trim();

  window.clearTimeout(tasteSearchTimer);
  if (tasteSearchController) {
    tasteSearchController.abort();
    tasteSearchController = null;
  }
  tasteTunerStatus.textContent = "";

  if (query.length < 2) {
    closeTasteMovieResults();
    return;
  }

  tasteSearchTimer = window.setTimeout(() => {
    searchTasteMovies(query);
  }, 220);
});

// Arrow keys and Enter make the inline movie result list usable without a pointer.
tasteMovieSearchInput.addEventListener("keydown", (event) => {
  if (tasteMovieResults.hidden || !tasteSearchResults.length) {
    const query = tasteMovieSearchInput.value.trim();

    if (event.key === "ArrowDown" && query.length >= 2) {
      event.preventDefault();
      searchTasteMovies(query);
    }
    return;
  }

  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeTasteMovieResults();
    return;
  }

  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
    event.preventDefault();
    tasteHighlightedResult = getNextOptionIndex(
      tasteHighlightedResult,
      event.key === "ArrowDown" ? 1 : -1,
      tasteSearchResults.length
    );
    highlightMovieOption(
      tasteMovieSearchInput,
      tasteMovieResults,
      tasteHighlightedResult
    );
  }

  if (event.key === "Enter" && tasteHighlightedResult >= 0) {
    event.preventDefault();
    selectTasteMovie(tasteSearchResults[tasteHighlightedResult]);
  }
});

// Coming back to a typed title, such as after hiding a phone keyboard, brings its matches back.
tasteMovieSearchInput.addEventListener("focus", () => {
  const query = tasteMovieSearchInput.value.trim();

  if (query.length >= 2 && tasteMovieResults.hidden) {
    searchTasteMovies(query);
  }
});

// Leaving the inline search closes its list so it never floats over later sections.
tasteMovieSearchInput.addEventListener("blur", () => {
  const wasSearching = Boolean(tasteSearchController) && tasteMovieResults.hidden;
  window.clearTimeout(tasteSearchTimer);
  closeTasteMovieResults();

  if (wasSearching) {
    tasteTunerStatus.textContent = "";
  }
});

// Pressing inside a result list keeps focus in its search box, including on the scrollbar.
[movieResultsEl, tasteMovieResults].forEach((listElement) => {
  listElement.addEventListener("mousedown", (event) => event.preventDefault());
});

// Close and action buttons are wired to their matching modal, account, watchlist, and feedback flows.
movieSearchClose.addEventListener("click", closeMoviePicker);
relatedResultsClose.addEventListener("click", closeRelatedResults);
accountButton.addEventListener("click", handleAccountButtonClick);
accountClose.addEventListener("click", closeAccountModal);
wantWatchButton.addEventListener("click", handleWantToWatch);
watchlistBack.addEventListener("click", () => closeWatchlist({ updateHistory: true }));
watchlistPickButton.addEventListener("click", pickWatchlistMovie);
tasteProfileClose.addEventListener("click", closeTasteProfile);
movieFeedbackClose.addEventListener("click", () => closeMovieFeedbackModal());
movieLikedButton.addEventListener("click", () => handleWatchlistFeedback("liked"));
movieDislikedButton.addEventListener("click", () => handleWatchlistFeedback("disliked"));
movieWatchedButton.addEventListener("click", () => handleWatchlistFeedback("watched"));
movieRequeueButton.addEventListener("click", () =>
  handleWatchlistFeedback("want_to_watch")
);
tasteLikedButton.addEventListener("click", () => handleTasteFeedback("liked"));
tasteDislikedButton.addEventListener("click", () => handleTasteFeedback("disliked"));
siteNoticeAction.addEventListener("click", async () => {
  await openAccountData(accountButton);

  if (!accountDataModal.hidden) {
    openAccountDataStep("recovery");
  }
});
siteNoticeDismiss.addEventListener("click", () => {
  if (isRecoveryPromptShown) {
    writeTabStorage(CODES_PROMPT_KEY, "dismissed");
  }

  showSiteNotice("");
  accountButton.focus();
});
accountMenuTaste.addEventListener("click", () => {
  closeAccountMenu();
  openTasteProfile(accountButton);
});
accountMenuWatchlist.addEventListener("click", () => {
  closeAccountMenu();
  openWatchlist(accountButton);
});
siteNavWatchlist.addEventListener("click", (event) => {
  // Modified clicks still open the watch list address in a new tab or window.
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
    return;
  }

  event.preventDefault();
  openWatchlist(siteNavWatchlist);
});
accountMenuData.addEventListener("click", () => {
  closeAccountMenu();
  openAccountData(accountButton);
});
accountMenuLogout.addEventListener("click", () => {
  closeAccountMenu();
  handleAccountLogout();
});
accountMenu.addEventListener("keydown", handleAccountMenuKeydown);

// The account button opens the menu from the keyboard the way menu buttons usually do.
accountButton.addEventListener("keydown", (event) => {
  if (authState.user && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
    event.preventDefault();
    openAccountMenu(event.key === "ArrowUp" ? accountMenuItems.length - 1 : 0);
  }
});

// Auth mode tabs switch the account form between login and registration fields.
setUpTabs(accountModeButtons, (button) => setAccountMode(button.dataset.authMode));

// Watch list tabs switch between movies still to watch and the watched history.
setUpTabs(watchlistTabs, (button) => setWatchlistView(button.dataset.watchlistView));

accountForm.addEventListener("submit", handleAccountSubmit);
accountLogoutButton.addEventListener("click", handleAccountLogout);

// The reset form replaces the login panel until it succeeds or is left.
forgotPasswordButton.addEventListener("click", () => {
  const username = accountUsername.value.trim();
  setAccountMode("reset");
  resetUsername.value = username;
  (username ? resetCode : resetUsername).focus();
});
resetBackButton.addEventListener("click", () => {
  resetForm.reset();
  setAccountMode("login");
  accountUsername.focus();
});
resetForm.addEventListener("submit", handlePasswordReset);

// New recovery codes stay on screen until the person confirms they are saved.
recoveryCopy.addEventListener("click", copyRecoveryCodes);
recoveryDownload.addEventListener("click", downloadRecoveryCodes);
recoveryDone.addEventListener("click", closeRecoveryCodes);
recoverySaved.addEventListener("change", () => {
  recoveryCodesStatus.textContent = "";
});
window.addEventListener("beforeunload", (event) => {
  const isLocking = document.documentElement.classList.contains("is-locking");

  if (!recoveryCodesModal.hidden && !recoverySaved.checked && !isLocking) {
    event.preventDefault();
  }
});
googleButton.addEventListener("click", () => startGoogleAuth("login"));
consentAgree.addEventListener("click", acceptConsent);
consentDecline.addEventListener("click", closeConsent);

// Account data actions cover linking, export, and the two confirmed deletions.
accountDataClose.addEventListener("click", closeAccountData);
googleLinkButton.addEventListener("click", handleGoogleLinkClick);
mergeYes.addEventListener("click", handleMergeAccounts);
mergeNo.addEventListener("click", handleCancelMerge);
accountExportButton.addEventListener("click", handleAccountExport);
passwordButton.addEventListener("click", () =>
  toggleDangerPanel(passwordButton, passwordPanel, getPasswordFocusTarget())
);
passwordCancel.addEventListener("click", () =>
  closeDangerPanel(passwordButton, passwordPanel, true)
);
passwordReauthButton.addEventListener("click", () => startGoogleAuth("reauth", "password"));
passwordPanel.addEventListener("submit", handlePasswordSave);
recoveryButton.addEventListener("click", () =>
  toggleDangerPanel(recoveryButton, recoveryPanel, recoveryPassword)
);
recoveryCancel.addEventListener("click", () =>
  closeDangerPanel(recoveryButton, recoveryPanel, true)
);
recoveryPanel.addEventListener("submit", handleNewRecoveryCodes);
deleteReauthButton.addEventListener("click", () => startGoogleAuth("reauth", "delete"));
clearTasteButton.addEventListener("click", () =>
  toggleDangerPanel(clearTasteButton, clearTasteConfirm, clearTasteNo)
);
clearTasteNo.addEventListener("click", () =>
  closeDangerPanel(clearTasteButton, clearTasteConfirm, true)
);
clearTasteYes.addEventListener("click", handleClearTasteData);
deleteAccountButton.addEventListener("click", () =>
  toggleDangerPanel(deleteAccountButton, deleteAccountForm, getDeleteFocusTarget())
);
deleteAccountNo.addEventListener("click", () =>
  closeDangerPanel(deleteAccountButton, deleteAccountForm, true)
);
deleteAccountForm.addEventListener("submit", handleDeleteAccount);

// Filter controls save every change right away so they survive a reload.
filterToggle.addEventListener("click", () => {
  const isOpening = filterFields.hidden;
  filterFields.hidden = !isOpening;
  filterToggle.setAttribute("aria-expanded", String(isOpening));
});
filterRuntime.addEventListener("change", updateFiltersFromControls);
filterDecade.addEventListener("change", updateFiltersFromControls);
filterProviders.addEventListener("change", updateFiltersFromControls);
filterClear.addEventListener("click", () => {
  clearFilters();
  filterToggle.focus();
});
filterHiddenReset.addEventListener("click", () => {
  getStoredHidden().forEach((movie) => sessionHiddenIds.delete(movie.tmdbId));
  writeStoredHidden([]);
  renderFilters();
  filterSummary.textContent = "Hidden movies can be suggested again.";
  filterToggle.focus();
});

// The watch list title filter waits for a typing pause so status updates stay calm.
watchlistFilter.addEventListener("input", () => {
  window.clearTimeout(watchlistFilterTimer);
  watchlistFilterTimer = window.setTimeout(() => renderWatchlist(), 200);
});
watchlistSort.addEventListener("change", () => renderWatchlist());

// Clicking modal backdrops closes the active overlay while preserving clicks inside each popover.
LAYERED_MODALS.forEach(([modal, closeModal]) => {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });
});

// Escape closes the foremost open modal or page-level overlay, topmost first.
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || event.defaultPrevented) {
    return;
  }

  if (closeTopModal()) {
    return;
  }

  if (!accountMenu.hidden) {
    closeAccountMenu();
    accountButton.focus();
  } else if (!watchlistPage.hidden && !event.target.closest?.("input, select")) {
    closeWatchlist({ updateHistory: true });
  }
});

// Outside clicks dismiss transient popovers like search results and the account menu.
document.addEventListener("click", (event) => {
  if (!movieSearchModal.hidden && !event.target.closest(".movie-search-popover")) {
    closeResults();
  }

  if (!accountMenu.hidden && !event.target.closest(".account-corner")) {
    closeAccountMenu();
  }
});

// Discovery controls trigger pick-based, surprise, or genre/actor recommendations.
pickSearchButton.addEventListener("click", () => {
  searchPickRecommendations();
});

pickResultsButton.addEventListener("click", () => {
  showLastPickRecommendations();
});

surpriseButton.addEventListener("click", () => {
  openRelatedResults(surpriseButton);
  searchSurpriseMovie();
});

genreActorForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const text = genreActorInput.value.trim();

  if (!text) {
    genreActorInput.focus();
    return;
  }

  searchRelatedMovies(text, genreActorInput);
});

genreChips.addEventListener("click", (event) => {
  const chip = event.target.closest("[data-genre]");

  if (chip) {
    searchRelatedMovies(chip.dataset.genre, chip);
  }
});

// Ratings still waiting on their short delay are sent before the page goes away.
window.addEventListener("pagehide", () => {
  ratingTimers.forEach((pending) => pending.save());
});

window.addEventListener("online", handleReconnect);

// Browser history events keep the watchlist page and home view in sync with the hash.
window.addEventListener("popstate", syncViewFromLocation);
window.addEventListener("hashchange", syncViewFromLocation);

// The phone's back button or swipe closes the front window instead of leaving the site.
window.addEventListener("popstate", handleBackStep);
LAYERED_MODALS.forEach(([modal]) => {
  new MutationObserver(syncBackSteps).observe(modal, {
    attributes: true,
    attributeFilter: ["hidden"]
  });
});
document.addEventListener("click", (event) => {
  // Jumping to a section is not a step back, even when it reuses the current address.
  if (!event.defaultPrevented && event.target.closest?.('a[href^="#"]')) {
    backStepHref = "";
  }
});

// Initial rendering hydrates the main screen, poster wall, account state, and hash-based view.
createFilterControls();
renderFilters();
renderPosterSlots();
setAccountMode("login");
const siteConfigReady = loadSiteConfig();
const authStateReady = loadAuthState();
restoreView();
handleAuthRedirect();
syncViewFromLocation();

// Sends the chat transcript and current poster picks to the server, then renders the assistant reply.
async function sendChatMessage(text) {
  if (isChatLoading) {
    return;
  }

  const userMessage = addMessage("user", text);
  conversation.push({ role: "user", text });
  setLoading(true);

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: conversation,
        favoriteMovies: getFavoriteMoviePayload()
      })
    });

    const data = await readJsonResponse(response);

    if (!response.ok || !data.reply) {
      throw createRequestError(response, data, "The movie assistant had trouble replying.");
    }

    addMessage("model", stripEmphasisMarks(data.reply));
    conversation.push({ role: "model", text: data.reply });
  } catch (error) {
    // A failed message goes back in the box, ahead of anything typed since.
    conversation.pop();
    userMessage.remove();
    input.value = input.value ? `${text}\n${input.value}` : text;
    addMessage(
      "model",
      `${getErrorMessage(error)} Your message is back in the box so you can send it again.`
    );
  } finally {
    setLoading(false);
  }
}

// Runs one recommendation request with shared loading, error, retry, and stale-response handling.
async function runRelatedRequest(options) {
  if (relatedController) {
    relatedController.abort();
  }

  const controller = new AbortController();
  relatedController = controller;
  lastRelatedRequest = options;
  lastHiddenMovie = null;
  setRelatedLoading(true);
  resetRelatedView();
  relatedResultsTitle.textContent = options.loadingTitle;
  relatedResultsStatus.textContent = options.loadingStatus;
  relatedResultsModal.scrollTop = 0;
  relatedResultsTitle.focus();

  try {
    const response = await options.send(controller.signal);
    const data = await readJsonResponse(response);

    if (!response.ok) {
      throw createRequestError(response, data, "The search didn't work. Please try again.");
    }

    if (controller.signal.aborted) {
      return;
    }

    if (options.onSuccess) {
      options.onSuccess(data);
    }

    showRelatedView(data, options.showDetail ? data.results?.[0] : null);
  } catch (error) {
    if (controller.signal.aborted) {
      return;
    }

    resetRelatedView();
    relatedResultsTitle.textContent = "Something went wrong";
    relatedResultsStatus.textContent = getErrorMessage(error);
    renderRelatedBackButton();
    relatedResultsTools.append(
      createSmallButton("Try again", () => runRelatedRequest(options))
    );
  } finally {
    if (relatedController === controller) {
      relatedController = null;
      setRelatedLoading(false);
    }
  }
}

// Searches TMDB through the server for a genre or actor query and opens the recommendation modal.
function searchRelatedMovies(query, returnFocusElement = genreActorInput) {
  openRelatedResults(returnFocusElement);
  runRelatedRequest({
    loadingTitle: "Searching",
    loadingStatus: `Looking for ${query} movies...`,
    send: (signal) =>
      fetch(`/api/movies/related?${createRelatedParams(query)}`, { signal })
  });
}

// Builds the query string for a genre or actor search, leaving out filters that are not set.
function createRelatedParams(query) {
  const params = new URLSearchParams({ query });
  const filters = getFilterPayload();
  const excludeIds = getStoredHidden().map((movie) => movie.tmdbId);

  if (filters.runtimeMax) {
    params.set("runtimeMax", filters.runtimeMax);
  }

  if (filters.decade) {
    params.set("decade", filters.decade);
  }

  if (filters.providers.length) {
    params.set("providers", filters.providers.join(","));
  }

  if (excludeIds.length) {
    params.set("excludeIds", excludeIds.join(","));
  }

  return params;
}

// Posts a recommendation request with the active filters and hidden movies attached.
function postMovieRequest(path, body, signal, extraExcludeIds = []) {
  return fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      ...body,
      filters: getFilterPayload(),
      excludeIds: [
        ...new Set([
          ...extraExcludeIds,
          ...getStoredHidden().map((movie) => movie.tmdbId)
        ])
      ]
    })
  });
}

// Requests recommendations based on the currently selected poster picks.
function searchPickRecommendations() {
  const picks = selectedMovies.filter(Boolean);

  openRelatedResults(pickSearchButton);

  if (!picks.length) {
    lastRelatedRequest = null;
    resetRelatedView();
    relatedResultsTitle.textContent = "Add movie picks";
    relatedResultsStatus.textContent =
      "Choose one to four movies first, then we can match the mood.";
    relatedResultsTools.append(
      createSmallButton("Pick a movie", () => {
        closeRelatedResults();
        openMoviePicker(0);
      })
    );
    relatedResultsTitle.focus();
    return;
  }

  const pickKey = getPickResultKey();
  runRelatedRequest({
    loadingTitle: "Finding your matches",
    loadingStatus: "Comparing your picks with movies that share their genres, people, and themes...",
    send: (signal) =>
      postMovieRequest(
        "/api/movies/recommendations",
        { favoriteMovies: getFavoriteMoviePayload() },
        signal
      ),
    onSuccess: (data) => cachePickRecommendations(data, pickKey)
  });
}

// Finds movies similar to one result while keeping the current view available through Back.
function searchMoreLike(movie) {
  rememberRelatedView(movie.id);
  runRelatedRequest({
    loadingTitle: `More like ${movie.title}`,
    loadingStatus: "Finding movies in the same vein...",
    send: (signal) =>
      postMovieRequest(
        "/api/movies/more-like",
        { movieId: movie.id },
        signal,
        selectedMovies.filter(Boolean).map((pick) => pick.id)
      )
  });
}

// Shows one movie for tonight and remembers it so this visit never repeats a surprise.
function searchSurpriseMovie() {
  runRelatedRequest({
    loadingTitle: "Surprise Me",
    loadingStatus: "Picking one movie for tonight...",
    showDetail: true,
    send: (signal) =>
      postMovieRequest("/api/movies/surprise", {}, signal, [...surpriseSeenIds]),
    onSuccess: (data) => {
      (data.results || []).forEach((movie) => surpriseSeenIds.add(movie.id));
    }
  });
}

// Searches TMDB title matches for the active empty poster slot.
async function searchMovies(query) {
  if (activeSlotIndex === -1 || selectedMovies[activeSlotIndex]) {
    setMovieStatus("Pick an empty poster slot first.");
    closeResults();
    return;
  }

  if (searchController) {
    searchController.abort();
  }

  const controller = new AbortController();
  searchController = controller;
  setMovieStatus("Searching...");

  try {
    const results = await fetchTitleMatches(query, controller.signal);

    if (controller.signal.aborted) {
      return;
    }

    searchResults = results;
    highlightedResult = searchResults.length ? 0 : -1;
    setMovieStatus(formatMatchCount(searchResults.length));
    renderResults();
  } catch (error) {
    if (controller.signal.aborted) {
      return;
    }

    closeResults();
    setMovieStatus(getErrorMessage(error));
  }
}

// Searches TMDB for the inline taste tuner and ignores stale responses as the query changes.
async function searchTasteMovies(query) {
  if (tasteSearchController) {
    tasteSearchController.abort();
  }

  const controller = new AbortController();
  tasteSearchController = controller;
  tasteTunerStatus.textContent = "Searching...";

  try {
    const results = await fetchTitleMatches(query, controller.signal);

    if (controller.signal.aborted) {
      return;
    }

    tasteSearchResults = results;
    tasteHighlightedResult = tasteSearchResults.length ? 0 : -1;
    tasteTunerStatus.textContent = formatMatchCount(tasteSearchResults.length);
    renderTasteMovieResults();
  } catch (error) {
    if (controller.signal.aborted) {
      return;
    }

    closeTasteMovieResults();
    tasteTunerStatus.textContent = getErrorMessage(error);
  }
}

// Fetches title matches shared by the poster picker and the taste tuner.
async function fetchTitleMatches(query, signal) {
  const response = await fetch(
    `/api/movies/search?query=${encodeURIComponent(query)}`,
    { signal }
  );
  const data = await readJsonResponse(response);

  if (!response.ok) {
    throw createRequestError(response, data, "Title search didn't work. Please try again.");
  }

  return Array.isArray(data.results) ? data.results : [];
}

// Describes how many title matches are listed.
function formatMatchCount(count) {
  if (!count) {
    return "No matches found. Check the spelling or try another title.";
  }

  return count === 1 ? "1 match. Pick it below." : `${count} matches. Pick one below.`;
}

// Renders movie matches below the taste-tuner input using the shared search-result visual style.
function renderTasteMovieResults() {
  if (!tasteSearchResults.length) {
    closeTasteMovieResults();
    return;
  }

  renderMovieOptions(
    tasteMovieSearchInput,
    tasteMovieResults,
    tasteSearchResults,
    selectTasteMovie
  );
  highlightMovieOption(tasteMovieSearchInput, tasteMovieResults, tasteHighlightedResult);

  // An on-screen keyboard can cover the matches, so the search box moves up to make room.
  const visibleHeight = window.visualViewport?.height || window.innerHeight;
  if (tasteMovieResults.getBoundingClientRect().bottom > visibleHeight) {
    tasteMovieSearchInput.scrollIntoView({ block: "start" });
  }
}

// Moves a search result into the reaction card where it can be marked liked or disliked.
function selectTasteMovie(movie) {
  selectedTasteMovie = movie;
  tasteMovieSearchInput.value = "";
  closeTasteMovieResults();
  renderTasteMovieSelection();
  tasteTunerStatus.textContent = "Choose Liked or Disliked to update your profile.";
  tasteTunerMovieTitle.focus();
}

// Shows the selected movie's art and summary without injecting remote copy as HTML.
function renderTasteMovieSelection() {
  tasteTunerPoster.replaceChildren();

  if (!selectedTasteMovie) {
    tasteTunerSelection.hidden = true;
    return;
  }

  tasteTunerPoster.append(createPosterArt(selectedTasteMovie));
  tasteTunerMovieTitle.textContent = formatMovieTitle(selectedTasteMovie);
  tasteTunerMovieOverview.textContent =
    selectedTasteMovie.overview || "No synopsis available.";
  tasteTunerSelection.hidden = false;
}

// Clears the inline result list and its active-descendant accessibility state.
function closeTasteMovieResults() {
  if (tasteSearchController) {
    tasteSearchController.abort();
    tasteSearchController = null;
  }

  tasteSearchResults = [];
  tasteHighlightedResult = -1;
  tasteMovieResults.hidden = true;
  tasteMovieResults.replaceChildren();
  tasteMovieSearchInput.setAttribute("aria-expanded", "false");
  tasteMovieSearchInput.removeAttribute("aria-activedescendant");
}

// Renders the movie-picker listbox and keeps its active-descendant accessibility state in sync.
function renderResults() {
  if (!searchResults.length) {
    closeResults();
    return;
  }

  renderMovieOptions(movieSearchInput, movieResultsEl, searchResults, addSelectedMovie);
  highlightMovieOption(movieSearchInput, movieResultsEl, highlightedResult);
}

// Fills a combobox listbox with movie options; focus stays in the input throughout.
function renderMovieOptions(inputElement, listElement, movies, onSelect) {
  listElement.replaceChildren();

  movies.forEach((movie, index) => {
    const option = document.createElement("li");
    option.setAttribute("role", "option");
    option.setAttribute("aria-selected", "false");
    option.id = `${listElement.id}-option-${index}`;
    option.addEventListener("click", () => onSelect(movie));

    const row = document.createElement("div");
    row.className = "movie-result";

    const poster = document.createElement("div");
    poster.className = "result-poster";
    poster.setAttribute("aria-hidden", "true");
    poster.append(createPosterArt(movie));

    const details = document.createElement("span");
    details.className = "result-copy";

    const title = document.createElement("strong");
    title.textContent = formatMovieTitle(movie);

    const overview = document.createElement("span");
    overview.setAttribute("aria-hidden", "true");
    overview.textContent = movie.overview || "No synopsis available.";

    details.append(title, overview);
    row.append(poster, details);
    option.append(row);
    listElement.append(option);
  });

  listElement.hidden = false;
  inputElement.setAttribute("aria-expanded", "true");
}

// Marks one listbox option active without rebuilding the list.
function highlightMovieOption(inputElement, listElement, activeIndex) {
  Array.from(listElement.children).forEach((option, index) => {
    option.setAttribute("aria-selected", String(index === activeIndex));
  });

  const activeOption = listElement.children[activeIndex];

  if (!activeOption) {
    inputElement.removeAttribute("aria-activedescendant");
    return;
  }

  inputElement.setAttribute("aria-activedescendant", activeOption.id);

  // Scroll only the list itself so the page behind it stays still.
  const optionTop = activeOption.offsetTop;
  const optionBottom = optionTop + activeOption.offsetHeight;

  if (optionTop < listElement.scrollTop) {
    listElement.scrollTop = optionTop;
  } else if (optionBottom > listElement.scrollTop + listElement.clientHeight) {
    listElement.scrollTop = optionBottom - listElement.clientHeight;
  }
}

// Steps through a list and wraps at both ends.
function getNextOptionIndex(currentIndex, step, length) {
  if (currentIndex < 0) {
    return step > 0 ? 0 : length - 1;
  }

  return (currentIndex + step + length) % length;
}

// Adds a chosen TMDB movie to the current poster slot while preventing duplicates.
function addSelectedMovie(movie) {
  if (selectedMovies.some((selected) => selected?.id === movie.id)) {
    setMovieStatus("That title is already on the board.");
    closeResults();
    return;
  }

  if (activeSlotIndex === -1 || selectedMovies[activeSlotIndex]) {
    activeSlotIndex = selectedMovies.findIndex((selected) => !selected);
  }

  if (activeSlotIndex === -1) {
    setMovieStatus("Remove a poster to add another title.");
    closeResults();
    return;
  }

  const slotIndex = activeSlotIndex;
  selectedMovies[slotIndex] = movie;
  renderPosterSlots();
  closeMoviePicker();
  focusPosterSlot(slotIndex);
  moodStatus.textContent = `Added ${formatMovieTitle(movie)} to slot ${slotIndex + 1}.`;
}

// Stores the latest pick-based recommendations so they can be reopened while the picks are unchanged.
function cachePickRecommendations(data, pickKey) {
  lastPickRecommendationsData = data;
  lastPickRecommendationKey = pickKey;
  updatePickSearchButtonState();
}

// Reopens the cached pick recommendation results when they still match the current picks.
function showLastPickRecommendations() {
  if (isRelatedLoading || !hasCurrentPickRecommendations()) {
    return;
  }

  openRelatedResults(pickResultsButton);
  lastRelatedRequest = null;
  showRelatedView(lastPickRecommendationsData);
}

// Renders the four poster-pick slots, including add buttons and filled poster cards.
function renderPosterSlots() {
  posterGrid.replaceChildren();

  selectedMovies.forEach((movie, index) => {
    const slot = document.createElement("div");
    slot.className = `poster-slot${movie ? " poster-filled" : ""}`;

    if (!movie) {
      const addButton = document.createElement("button");
      addButton.type = "button";
      addButton.className = "poster-add-button";
      addButton.dataset.addMovieSlot = index;
      addButton.setAttribute("aria-label", `Pick movie for poster slot ${index + 1}`);

      const plus = document.createElement("span");
      plus.className = "plus-mark";
      plus.textContent = "+";

      addButton.append(plus);
      slot.append(addButton);
      posterGrid.append(slot);
      return;
    }

    const frame = document.createElement("div");
    frame.className = "poster-frame";

    if (movie.posterUrl) {
      frame.append(createPosterArt(movie));
    } else {
      const missing = document.createElement("div");
      missing.className = "poster-missing";
      missing.setAttribute("aria-hidden", "true");
      missing.textContent = movie.title;
      frame.append(missing);
    }

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-movie";
    removeButton.dataset.removeMovieSlot = index;
    removeButton.setAttribute("aria-label", `Remove ${movie.title}`);
    removeButton.textContent = "x";
    frame.append(removeButton);

    const title = document.createElement("h3");
    title.textContent = movie.title;

    const meta = document.createElement("p");
    meta.textContent = movie.year || "Year unknown";

    slot.append(frame, title, meta);
    posterGrid.append(slot);
  });

  updatePickSearchButtonState();
  scheduleViewSave();
}

// Saves the picks and results shortly after they change. A phone gives no warning before it reloads a page.
function scheduleViewSave() {
  window.clearTimeout(viewSaveTimer);
  viewSaveTimer = window.setTimeout(saveView, 250);
}

function saveView() {
  const isOpen = !relatedResultsModal.hidden && !isRelatedLoading && Boolean(lastRelatedResultsData);
  const view = {
    savedAt: Date.now(),
    picks: selectedMovies,
    hiddenIds: [...sessionHiddenIds],
    results: isOpen
      ? {
          data: lastRelatedResultsData,
          movie: selectedRelatedMovie,
          scrollTop: relatedResultsModal.scrollTop,
          history: relatedHistory.map((entry) => ({ ...entry, request: null }))
        }
      : null
  };

  // Half-finished loads must start again after a reload, so their markers stay behind.
  writeTabStorage(
    VIEW_KEY,
    JSON.stringify(view, (key, value) => (key.endsWith("Loading") ? undefined : value))
  );
}

// Puts back the picks and any open results after a reload.
function restoreView() {
  try {
    const view = JSON.parse(readTabStorage(VIEW_KEY) || "null");

    if (!view || Date.now() - view.savedAt > VIEW_MAX_AGE_MS) {
      return;
    }

    view.picks.slice(0, selectedMovies.length).forEach((movie, index) => {
      selectedMovies[index] = movie;
    });
    view.hiddenIds.forEach((id) => sessionHiddenIds.add(id));
    renderPosterSlots();

    if (view.results?.data) {
      const { data, movie, scrollTop, history: earlierViews } = view.results;
      openRelatedResults(pickSearchButton);
      relatedHistory = earlierViews;
      lastRelatedRequest = null;
      showRelatedView(data, movie);
      relatedResultsModal.scrollTop = scrollTop;
    }
  } catch (error) {
    // An unreadable copy only means starting fresh.
    writeTabStorage(VIEW_KEY, "");
  }
}

// Moves focus to the button inside one poster slot after its contents change.
function focusPosterSlot(slotIndex) {
  posterGrid.children[slotIndex]?.querySelector("button")?.focus();
}

// Creates decorative poster art, since every place that uses it also shows the title as text.
function createPosterArt(movie) {
  if (!movie.posterUrl) {
    return document.createTextNode("No art");
  }

  const image = document.createElement("img");
  image.src = movie.posterUrl;
  image.alt = "";
  image.loading = "lazy";
  image.addEventListener("error", () => image.replaceWith("No art"));
  return image;
}

// Opens the movie picker for one poster slot and prepares its search state.
function openMoviePicker(slotIndex) {
  activeSlotIndex = slotIndex;
  movieSearchTitle.textContent = `Pick a movie for slot ${slotIndex + 1}`;
  movieSearchInput.value = "";
  setMovieStatus("");
  closeResults();
  movieSearchModal.hidden = false;
  document.body.classList.add("search-open");
  movieSearchInput.focus();
}

// Closes the movie picker and returns focus to the slot that launched it.
function closeMoviePicker() {
  window.clearTimeout(searchTimer);

  if (searchController) {
    searchController.abort();
  }

  movieSearchModal.hidden = true;
  document.body.classList.remove("search-open");
  movieSearchInput.value = "";
  setMovieStatus("");
  closeResults();
  focusPosterSlot(activeSlotIndex);
  activeSlotIndex = -1;
}

// Builds the filter options once; saved values are applied by renderFilters.
function createFilterControls() {
  DECADES.forEach((decade) => {
    const option = document.createElement("option");
    option.value = String(decade);
    option.textContent = `${decade}s`;
    filterDecade.append(option);
  });

  STREAMING_SERVICES.forEach((service) => {
    const label = document.createElement("label");
    label.className = "check-option";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.value = service.key;

    const name = document.createElement("span");
    name.textContent = service.name;

    label.append(checkbox, name);
    filterProviders.append(label);
  });
}

// Reads saved filters and keeps only values this page still offers.
function readStoredFilters() {
  const saved = readStorage(FILTERS_STORAGE_KEY) || {};
  const services = Array.isArray(saved.services) ? saved.services : [];

  return {
    runtimeMax: RUNTIME_LABELS.has(saved.runtimeMax) ? saved.runtimeMax : null,
    decade: DECADES.includes(saved.decade) ? saved.decade : null,
    services: STREAMING_SERVICES.map((service) => service.key).filter((key) =>
      services.includes(key)
    )
  };
}

// Copies the filter controls into state, saves them, and refreshes the summary.
function updateFiltersFromControls() {
  activeFilters = {
    runtimeMax: Number(filterRuntime.value) || null,
    decade: Number(filterDecade.value) || null,
    services: Array.from(filterProviders.querySelectorAll("input:checked")).map(
      (checkbox) => checkbox.value
    )
  };
  writeStorage(FILTERS_STORAGE_KEY, activeFilters);
  renderFilters();
}

// Resets every filter and saves the empty state.
function clearFilters() {
  activeFilters = { runtimeMax: null, decade: null, services: [] };
  writeStorage(FILTERS_STORAGE_KEY, activeFilters);
  renderFilters();
}

// Syncs the filter controls, summary, and clear button with the active filters.
function renderFilters() {
  filterRuntime.value = activeFilters.runtimeMax ? String(activeFilters.runtimeMax) : "";
  filterDecade.value = activeFilters.decade ? String(activeFilters.decade) : "";
  Array.from(filterProviders.querySelectorAll("input")).forEach((checkbox) => {
    checkbox.checked = activeFilters.services.includes(checkbox.value);
  });

  const isActive = hasActiveFilters();
  const summary = describeFilters();
  filterSummary.textContent = isActive ? summary : "No filters on";
  filterClear.hidden = !isActive;
  searchFilterNote.hidden = !isActive;
  searchFilterNote.textContent = isActive ? `Filters on: ${summary}` : "";

  const hiddenCount = getStoredHidden().length;
  filterHidden.hidden = !hiddenCount;
  filterHiddenText.textContent = `${hiddenCount} movie${
    hiddenCount === 1 ? "" : "s"
  } marked Not interested in this browser.`;

  updatePickSearchButtonState();
}

// Reports whether any filter is narrowing results.
function hasActiveFilters() {
  return Boolean(
    activeFilters.runtimeMax || activeFilters.decade || activeFilters.services.length
  );
}

// Describes the active filters in plain words.
function describeFilters() {
  const parts = [];

  if (activeFilters.runtimeMax) {
    parts.push(RUNTIME_LABELS.get(activeFilters.runtimeMax).toLowerCase());
  }

  if (activeFilters.decade) {
    parts.push(`${activeFilters.decade}s`);
  }

  if (activeFilters.services.length) {
    const names = STREAMING_SERVICES.filter((service) =>
      activeFilters.services.includes(service.key)
    ).map((service) => service.name);
    parts.push(`on ${names.join(" or ")}`);
  }

  const summary = parts.join(", ");
  return summary.charAt(0).toUpperCase() + summary.slice(1);
}

// Converts the active filters into the shape the API expects.
function getFilterPayload() {
  return {
    runtimeMax: activeFilters.runtimeMax,
    decade: activeFilters.decade,
    providers: STREAMING_SERVICES.filter((service) =>
      activeFilters.services.includes(service.key)
    ).flatMap((service) => service.ids)
  };
}

// Reads JSON from browser storage, treating blocked or damaged storage as empty.
function readStorage(key) {
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch (error) {
    return null;
  }
}

// Writes JSON to browser storage and reports whether it was saved.
function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    return false;
  }
}

// Reads a value kept only for this browser tab.
function readTabStorage(key) {
  try {
    return window.sessionStorage.getItem(key) || "";
  } catch (error) {
    return "";
  }
}

// Keeps a value for this browser tab, or forgets it when the value is empty.
function writeTabStorage(key, value) {
  try {
    if (value) {
      window.sessionStorage.setItem(key, value);
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch (error) {
    // Without storage the page still works; it just forgets this between loads.
  }
}

// Returns the movies marked Not interested in this browser.
function getStoredHidden() {
  const saved = readStorage(HIDDEN_STORAGE_KEY);
  return Array.isArray(saved)
    ? saved.filter((movie) => Number.isInteger(movie?.tmdbId) && movie.tmdbId > 0)
    : [];
}

// Saves the browser's Not interested list, keeping the newest entries.
function writeStoredHidden(movies) {
  return writeStorage(HIDDEN_STORAGE_KEY, movies.slice(-HIDDEN_STORAGE_LIMIT));
}

// Saves a Not interested choice to the account, or to this browser for guests.
async function saveHiddenMovie(movie, storedInAccount) {
  const entry = { tmdbId: movie.id, title: movie.title, year: movie.year || "" };

  if (!storedInAccount) {
    const others = getStoredHidden().filter((saved) => saved.tmdbId !== movie.id);

    if (!writeStoredHidden([...others, entry])) {
      throw new Error("Your browser blocked saving that choice.");
    }
    renderFilters();
    return;
  }

  await sendJsonRequest("/api/movies/hidden", "POST", entry);
}

// Removes a Not interested choice from wherever it was saved.
async function removeHiddenMovie(tmdbId, storedInAccount) {
  if (!storedInAccount) {
    writeStoredHidden(getStoredHidden().filter((saved) => saved.tmdbId !== tmdbId));
    renderFilters();
    return;
  }

  await sendJsonRequest(
    `/api/movies/hidden?tmdbId=${encodeURIComponent(tmdbId)}`,
    "DELETE"
  );
}

// Sends a JSON request and returns its body, or throws the server's plain error.
async function sendJsonRequest(path, method, body) {
  const response = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await readJsonResponse(response);

  if (!response.ok) {
    throw createRequestError(response, data);
  }

  return data;
}

// Builds an error that carries the server's plain message, its code, and any wait time.
function createRequestError(response, data, fallback = "That didn't work. Please try again.") {
  let message = data.error || fallback;

  if (response.status === 429) {
    const seconds = Number(response.headers.get("Retry-After"));
    message = data.error || "Too many tries in a short time.";

    if (seconds > 0 && !/\d/.test(message)) {
      const minutes = Math.ceil(seconds / 60);
      message += seconds < 60
        ? ` Try again in ${Math.ceil(seconds)} seconds.`
        : ` Try again in about ${minutes} minute${minutes === 1 ? "" : "s"}.`;
    } else if (!data.error) {
      message += " Wait a little, then try again.";
    }
  }

  const error = new Error(message);
  error.code = data.code || "";
  return error;
}

// Turns network failures into a readable sentence and keeps the server's own messages.
function getErrorMessage(error) {
  return error instanceof TypeError
    ? navigator.onLine
      ? "We couldn't reach the server. Check your connection and try again."
      : "You're offline. Connect to the internet and try again."
    : error.message;
}

// Creates one of the thin outlined buttons used for secondary actions.
function createSmallButton(label, onClick, accessibleLabel = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "small-button";
  button.textContent = label;

  if (accessibleLabel) {
    button.setAttribute("aria-label", accessibleLabel);
  }

  button.addEventListener("click", onClick);
  return button;
}

// Empties the results dialog before a new list, detail, loading, or error view.
function resetRelatedView() {
  selectedRelatedMovie = null;
  relatedResultsModal.classList.remove("detail-open");
  relatedResultsTools.replaceChildren();
  relatedResultsGrid.replaceChildren();
  relatedResultsStatus.textContent = "";
  renderWantWatchButton();
  scheduleViewSave();
}

// Saves the current results view so Back can return to it and to the card that was used.
function rememberRelatedView(focusMovieId) {
  relatedHistory.push({
    data: lastRelatedResultsData,
    movie: selectedRelatedMovie,
    request: lastRelatedRequest,
    focusMovieId,
    scrollTop: relatedResultsModal.scrollTop
  });
  syncBackSteps();
}

// Returns to the previous results view and puts focus back where the user was.
function goBackInRelated() {
  if (relatedController) {
    relatedController.abort();
    relatedController = null;
    setRelatedLoading(false);
  }

  const previous = relatedHistory.pop();

  if (!previous) {
    return;
  }

  lastRelatedRequest = previous.request;
  lastHiddenMovie = null;
  showRelatedView(previous.data, previous.movie, previous.focusMovieId);
  relatedResultsModal.scrollTop = previous.scrollTop;
}

// Shows either a results list or one movie's detail, then moves focus to the right place.
function showRelatedView(data, movie = null, focusMovieId = null) {
  lastRelatedResultsData = data;
  relatedResultsModal.scrollTop = 0;

  if (movie) {
    showRelatedMovieDetail(movie);
    relatedResultsTitle.focus();
    return;
  }

  renderRelatedResults(data);

  const card = relatedResultsGrid.querySelector(
    `[data-movie-id="${Number(focusMovieId) || 0}"] .related-movie-open`
  );
  (card || relatedResultsTitle).focus();
}

// Adds the Back button when there is an earlier view to return to.
function renderRelatedBackButton() {
  if (!relatedHistory.length) {
    return;
  }

  const backButton = document.createElement("button");
  backButton.type = "button";
  backButton.className = "related-results-back";
  backButton.textContent = "Back";
  backButton.addEventListener("click", goBackInRelated);
  relatedResultsTools.append(backButton);
}

// Returns the results that have not been marked Not interested during this visit.
function getVisibleRelatedMovies(data) {
  return (Array.isArray(data?.results) ? data.results : []).filter(
    (movie) => !sessionHiddenIds.has(movie.id)
  );
}

// Names the results dialog for each kind of search.
function getRelatedTitle(data) {
  const matchName = data.matchName || data.query || "that search";

  if (data.matchType === "picks") {
    return "Recommendations from your picks";
  }

  if (data.matchType === "similar") {
    return `More like ${matchName}`;
  }

  if (data.matchType === "surprise") {
    return "Tonight's pick";
  }

  return `Matches for ${matchName}`;
}

// Reports whether filters left the server with fewer than its usual three movies.
function isShortenedByFilters(data) {
  return (
    hasActiveFilters() &&
    data.matchType !== "surprise" &&
    Array.isArray(data.results) &&
    data.results.length < 3
  );
}

// Adds a button that drops the filters and repeats the last search.
function renderClearFiltersButton() {
  if (!hasActiveFilters() || !lastRelatedRequest) {
    return;
  }

  const request = lastRelatedRequest;
  relatedResultsTools.append(
    createSmallButton("Clear filters and try again", () => {
      clearFilters();
      runRelatedRequest(request);
    })
  );
}

// Describes what the visible results are based on.
function getRelatedStatus(data, count) {
  const filterText = hasActiveFilters() ? ` Filters: ${describeFilters()}.` : "";
  const countText = `${isShortenedByFilters(data) ? "Only " : ""}${count} movie${
    count === 1 ? "" : "s"
  }`;

  if (data.matchType === "picks") {
    return `${countText} based on your picks.${filterText}`;
  }

  if (data.matchType === "similar") {
    return `${countText} in the same vein.${filterText}`;
  }

  return `${countText} from your ${
    data.matchType === "actor" ? "actor" : "genre"
  } search.${filterText}`;
}

// Renders either the recommendation grid or a helpful empty state.
function renderRelatedResults(data) {
  resetRelatedView();
  renderRelatedBackButton();
  relatedResultsTitle.textContent = getRelatedTitle(data);

  const movies = getVisibleRelatedMovies(data);

  if (!movies.length) {
    renderEmptyRelatedResults(data);
    renderUndoHideButton();
    return;
  }

  relatedResultsStatus.textContent = getRelatedStatus(data, movies.length);
  renderUndoHideButton();

  if (isShortenedByFilters(data)) {
    renderClearFiltersButton();
  }

  movies.forEach((movie) => relatedResultsGrid.append(createRelatedMovieCard(movie)));
}

// Explains an empty list and offers the most useful next step.
function renderEmptyRelatedResults(data) {
  const hadResults = Array.isArray(data.results) && data.results.length > 0;
  const isSurprise = data.matchType === "surprise";

  if (hadResults) {
    relatedResultsStatus.textContent = isSurprise
      ? "Want another?"
      : "You've cleared this list.";
    const request = lastRelatedRequest;

    if (request) {
      relatedResultsTools.append(
        createSmallButton(isSurprise ? "Try another" : "Find more", () =>
          runRelatedRequest(request)
        )
      );
    }
    return;
  }

  if (data.matchType === "none") {
    relatedResultsStatus.textContent = `We couldn't find a genre or actor called "${
      data.matchName || data.query
    }". Check the spelling or try another.`;
    return;
  }

  if (isSurprise && surpriseSeenIds.size) {
    relatedResultsStatus.textContent = hasActiveFilters()
      ? "You've seen every surprise that fits your filters."
      : "You've seen every surprise we have right now.";
    relatedResultsTools.append(
      createSmallButton("Start over", () => {
        surpriseSeenIds.clear();
        searchSurpriseMovie();
      })
    );
  } else {
    relatedResultsStatus.textContent = hasActiveFilters()
      ? `Nothing matched your filters: ${describeFilters()}.`
      : "No movie matches found. Try a different search.";
  }

  renderClearFiltersButton();
}

// Creates one result card whose title is a real button that covers the poster and copy.
function createRelatedMovieCard(movie) {
  const card = document.createElement("article");
  card.className = "related-movie-card";
  card.dataset.movieId = movie.id;

  const poster = document.createElement("div");
  poster.className = "related-movie-poster";
  poster.append(createPosterArt(movie));

  const copy = document.createElement("div");
  copy.className = "related-movie-copy";

  const title = document.createElement("h3");
  const openButton = document.createElement("button");
  openButton.type = "button";
  openButton.className = "related-movie-open";
  openButton.textContent = formatMovieTitle(movie);
  openButton.addEventListener("click", () => {
    rememberRelatedView(movie.id);
    lastHiddenMovie = null;
    showRelatedView(lastRelatedResultsData, movie);
  });
  title.append(openButton);
  copy.append(title);

  const facts = formatMovieFacts(movie);
  if (facts) {
    const meta = document.createElement("p");
    meta.className = "related-movie-facts";
    meta.textContent = facts;
    copy.append(meta);
  }

  const fitReason = String(movie.fitReason || "").trim();
  if (fitReason) {
    const reason = document.createElement("p");
    reason.className = "related-movie-reason";
    reason.textContent = fitReason;
    copy.append(reason);
  }

  const description = String(movie.description || movie.overview || "").trim();
  if (description !== fitReason || !description) {
    const overview = document.createElement("p");
    overview.className = "related-movie-overview";
    overview.textContent = description || "No synopsis available.";
    copy.append(overview);
  }

  card.append(poster, copy, createMovieChoiceRow(movie));
  return card;
}

// Creates the More like this and Not interested pair shared by cards and the detail view.
function createMovieChoiceRow(movie) {
  const row = document.createElement("div");
  row.className = "related-movie-choices";
  row.append(
    createSmallButton(
      "More like this",
      () => searchMoreLike(movie),
      `More like this: ${movie.title}`
    ),
    createSmallButton(
      "Not interested",
      () => hideRelatedMovie(movie),
      `Not interested: ${movie.title}`
    )
  );
  return row;
}

// Combines runtime and genres into one short line.
function formatMovieFacts(movie) {
  const genres = Array.isArray(movie.genres) ? movie.genres.slice(0, 3) : [];
  return [formatRuntime(movie.runtime), genres.join(", ")].filter(Boolean).join(" · ");
}

// Formats minutes as hours and minutes.
function formatRuntime(minutes) {
  const total = Math.round(Number(minutes) || 0);

  if (total <= 0) {
    return "";
  }

  const hours = Math.floor(total / 60);
  const rest = total % 60;
  return [hours ? `${hours} hr` : "", rest ? `${rest} min` : ""]
    .filter(Boolean)
    .join(" ");
}

// Removes a movie from the results, saves the choice, and offers Undo.
async function hideRelatedMovie(movie) {
  const wasDetail = Boolean(selectedRelatedMovie);
  const hidden = {
    movie,
    wasDetail: wasDetail && !relatedHistory.length,
    storedInAccount: Boolean(authState.user),
    saved: null
  };

  if (wasDetail && relatedHistory.length) {
    const previous = relatedHistory.pop();
    lastRelatedResultsData = previous.data;
    lastRelatedRequest = previous.request;
  }

  sessionHiddenIds.add(movie.id);
  lastHiddenMovie = hidden;
  hidden.saved = saveHiddenMovie(movie, hidden.storedInAccount);
  renderRelatedResults(lastRelatedResultsData);
  relatedResultsStatus.textContent = `${movie.title} is hidden and won't be suggested again. ${
    getVisibleRelatedMovies(lastRelatedResultsData).length
      ? ""
      : relatedResultsStatus.textContent
  }`.trim();
  relatedResultsTools.querySelector(".undo-hide-button")?.focus();

  try {
    await hidden.saved;
  } catch (error) {
    // The choice was not saved, so the card comes back with the reason.
    sessionHiddenIds.delete(movie.id);

    if (lastHiddenMovie === hidden) {
      lastHiddenMovie = null;
      showRelatedView(lastRelatedResultsData, hidden.wasDetail ? movie : null, movie.id);
      relatedResultsStatus.textContent = getErrorMessage(error);
    }
  }
}

// Adds an Undo button for the most recent Not interested choice.
function renderUndoHideButton() {
  if (!lastHiddenMovie) {
    return;
  }

  const button = createSmallButton(
    "Undo",
    () => undoHideRelatedMovie(),
    `Undo: bring back ${lastHiddenMovie.movie.title}`
  );
  button.classList.add("undo-hide-button");
  relatedResultsTools.append(button);
}

// Restores the last hidden movie to its original place in the list.
async function undoHideRelatedMovie() {
  const hidden = lastHiddenMovie;

  if (!hidden) {
    return;
  }

  lastHiddenMovie = null;
  sessionHiddenIds.delete(hidden.movie.id);
  showRelatedView(
    lastRelatedResultsData,
    hidden.wasDetail ? hidden.movie : null,
    hidden.movie.id
  );
  relatedResultsStatus.textContent = `${hidden.movie.title} is back.`;

  try {
    await hidden.saved;
    await removeHiddenMovie(hidden.movie.id, hidden.storedInAccount);
  } catch (error) {
    relatedResultsStatus.textContent = `${hidden.movie.title} may still be hidden. ${getErrorMessage(error)}`;
  }
}

// Opens one recommendation and fetches its providers, trailer, and essay without redrawing the page.
function showRelatedMovieDetail(movie) {
  resetRelatedView();
  selectedRelatedMovie = movie;
  renderRelatedMovieDetail(movie);

  loadMovieExtra(movie, "providerInfo", () => fetchMovieProviders(movie.id));
  loadMovieExtra(movie, "mediaInfo", () => fetchMovieMedia(movie));
}

// Loads one piece of detail data once, then updates only the sections that show it.
async function loadMovieExtra(movie, key, load) {
  const loadingKey = `${key}Loading`;

  if (!movie.id || movie[key] !== undefined || movie[loadingKey]) {
    return;
  }

  movie[loadingKey] = true;
  updateRelatedDetailExtras(movie);

  try {
    movie[key] = await load();
  } catch (error) {
    movie[key] = null;
  }

  movie[loadingKey] = false;
  updateRelatedDetailExtras(movie);
}

// Refreshes the poster, provider, and essay slots while the same movie is still open.
function updateRelatedDetailExtras(movie) {
  if (selectedRelatedMovie !== movie) {
    return;
  }

  const posterSlot = relatedResultsGrid.querySelector("[data-slot=poster]");
  const providerSlot = relatedResultsGrid.querySelector("[data-slot=providers]");
  const essaySlot = relatedResultsGrid.querySelector("[data-slot=essay]");

  if (!posterSlot || !providerSlot || !essaySlot) {
    return;
  }

  if (movie.mediaInfo?.trailer?.url && !posterSlot.querySelector("a")) {
    posterSlot.replaceChildren(createDetailPoster(movie));
  }

  const providers = createProviderSection(movie);
  providerSlot.replaceChildren(...(providers ? [providers] : []));

  if (!essaySlot.querySelector("iframe")) {
    const essay = createVideoEssaySection(movie);
    essaySlot.replaceChildren(...(essay ? [essay] : []));
  }
}

// Creates the detail poster, linked to the trailer once one is known.
function createDetailPoster(movie) {
  const art = createPosterArt(movie);
  const trailer = movie.mediaInfo?.trailer;

  if (!movie.posterUrl || !trailer?.url) {
    return art;
  }

  const trailerLink = document.createElement("a");
  trailerLink.href = trailer.url;
  trailerLink.target = "_blank";
  trailerLink.rel = "noopener noreferrer";
  trailerLink.className = "related-movie-trailer-link";
  trailerLink.addEventListener("click", (event) => {
    if (!hasConsent()) {
      event.preventDefault();
      openConsent(() => trailerLink.click(), trailerLink);
    }
  });
  trailerLink.setAttribute(
    "aria-label",
    `Play trailer for ${movie.title} on YouTube (opens in a new tab)`
  );

  const playLabel = document.createElement("span");
  playLabel.className = "related-movie-trailer-label";
  playLabel.setAttribute("aria-hidden", "true");
  playLabel.textContent = "▶  Play trailer";
  trailerLink.append(art, playLabel);
  return trailerLink;
}

// Renders the selected recommendation's poster, description, fit reason, links, and providers.
function renderRelatedMovieDetail(movie) {
  relatedResultsModal.classList.add("detail-open");
  renderRelatedBackButton();

  const isSurprise = lastRelatedResultsData?.matchType === "surprise";
  relatedResultsTitle.textContent = isSurprise
    ? `Tonight's pick: ${formatMovieTitle(movie)}`
    : formatMovieTitle(movie);

  if (isSurprise && !relatedHistory.length) {
    relatedResultsTools.append(createSmallButton("Try another", searchSurpriseMovie));
  }

  const detail = document.createElement("article");
  detail.className = "related-movie-detail";

  const posterBlock = document.createElement("div");
  posterBlock.className = "related-movie-poster-block";

  const poster = document.createElement("div");
  poster.className = "related-movie-poster";
  poster.dataset.slot = "poster";
  poster.append(createDetailPoster(movie));
  posterBlock.append(poster);

  const posterActions = document.createElement("div");
  posterActions.className = "related-movie-actions";

  if (movie.tmdbUrl) {
    posterActions.append(createExternalLinkButton(movie.tmdbUrl, "TMDB"));
  }

  posterActions.append(
    createExternalLinkButton(
      getLetterboxdSearchUrl(movie.title, movie.year),
      "Letterboxd",
      "/assets/letterboxd-logo.png"
    )
  );

  const providerSlot = document.createElement("div");
  providerSlot.dataset.slot = "providers";
  posterBlock.append(posterActions, providerSlot);

  const contentColumn = document.createElement("div");
  contentColumn.className = "related-movie-content";

  const descriptionCopy = document.createElement("div");
  descriptionCopy.className = "related-movie-description";

  const title = document.createElement("h3");
  title.textContent = formatMovieTitle(movie);
  descriptionCopy.append(title);

  const facts = formatMovieFacts(movie);
  if (facts) {
    const factsRow = document.createElement("p");
    factsRow.className = "related-movie-detail-facts";
    factsRow.textContent = facts;
    descriptionCopy.append(factsRow);
  }

  if (movie.voteAverage > 0) {
    const scoreRow = document.createElement("div");
    scoreRow.className = "related-movie-score-row";

    const score = document.createElement("p");
    score.className = "related-movie-score";
    score.textContent = `TMDB score: ${movie.voteAverage.toFixed(1)}/10`;
    scoreRow.append(score);
    descriptionCopy.append(scoreRow);
  }

  const description = document.createElement("p");
  description.textContent =
    movie.description || movie.overview || "No synopsis available.";
  descriptionCopy.append(description);

  const fitCopy = document.createElement("div");
  fitCopy.className = "related-movie-fit";

  const reasonLabel = document.createElement("span");
  reasonLabel.className = "movie-fit-label";
  reasonLabel.textContent = "Why it fits:";

  const reason = document.createElement("p");
  reason.textContent = getRelatedMovieFitReason(movie);
  fitCopy.append(reasonLabel, reason);

  const essaySlot = document.createElement("div");
  essaySlot.dataset.slot = "essay";

  contentColumn.append(
    descriptionCopy,
    fitCopy,
    createMovieChoiceRow(movie),
    essaySlot
  );
  detail.append(posterBlock, contentColumn);
  relatedResultsGrid.append(detail);
  renderWantWatchButton();
  updateRelatedDetailExtras(movie);
}

// Supplies a truthful fit explanation when a result arrives without its own.
function getRelatedMovieFitReason(movie) {
  const explicitReason = String(movie?.fitReason || "").trim();
  if (explicitReason) {
    return explicitReason;
  }

  const matchType = lastRelatedResultsData?.matchType;
  const matchName =
    lastRelatedResultsData?.matchName || lastRelatedResultsData?.query || "your search";

  if (matchType === "actor") {
    return `It features ${matchName}, the actor you searched for.`;
  }

  if (matchType === "genre") {
    return `It matches your search for ${matchName}.`;
  }

  if (matchType === "picks") {
    return "It shares traits with the movies you picked.";
  }

  if (matchType === "similar") {
    return `It shares traits with ${matchName}.`;
  }

  return "A well-liked movie picked for tonight.";
}

// Builds a Letterboxd search URL from a movie title and optional year.
function getLetterboxdSearchUrl(title, year) {
  const query = [title, year].filter(Boolean).join(" ");
  return `https://letterboxd.com/search/films/${encodeURIComponent(query)}/`;
}

// Creates a reusable external-link button with an optional service icon.
function createExternalLinkButton(href, label, iconSrc) {
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.className = "external-link-button";

  if (iconSrc) {
    const icon = document.createElement("img");
    icon.src = iconSrc;
    icon.alt = "";
    icon.setAttribute("aria-hidden", "true");
    anchor.append(icon);
  }

  anchor.append(document.createTextNode(label));
  return anchor;
}

// Fetches watch providers for one movie and returns empty provider groups on failure.
async function fetchMovieProviders(movieId) {
  const response = await fetch(
    `/api/movies/providers?movieId=${encodeURIComponent(movieId)}`
  );
  const data = await readJsonResponse(response);

  if (!response.ok) {
    throw createRequestError(response, data, "Provider lookup failed.");
  }

  return data;
}

// Fetches the selected movie's trailer and optional video-essay recommendation.
async function fetchMovieMedia(movie) {
  const params = new URLSearchParams({
    movieId: movie.id || "",
    title: movie.title || "",
    year: movie.year || ""
  });
  const response = await fetch(`/api/movies/media?${params}`);
  const data = await readJsonResponse(response);

  if (!response.ok) {
    throw createRequestError(response, data, "Movie media lookup failed.");
  }

  return data;
}

// Renders an embedded essay only when the lookup finds a strong embeddable match.
function createVideoEssaySection(movie) {
  if (!movie) {
    return null;
  }

  const essay = movie.mediaInfo?.essay;
  if (!movie.mediaInfoLoading && !essay?.embedUrl) {
    return null;
  }

  const section = document.createElement("section");
  section.className = "related-movie-essay";

  const heading = document.createElement("h3");
  heading.textContent = "Video Suggestion";
  section.append(heading);

  if (movie.mediaInfoLoading) {
    const loading = document.createElement("p");
    loading.textContent = "Looking for a thoughtful video essay...";
    section.append(loading);
    return section;
  }

  if (essay?.embedUrl && !hasConsent()) {
    const showButton = createSmallButton("Show video from YouTube", () => {
      openConsent(() => {
        const slot = section.parentElement;
        updateRelatedDetailExtras(movie);
        slot?.querySelector("a")?.focus();
      }, showButton);
    });
    section.append(showButton);
    return section;
  }

  if (essay?.embedUrl) {
    const frame = document.createElement("iframe");
    frame.src = essay.embedUrl;
    frame.title = essay.title || `${movie.title} video essay`;
    frame.loading = "lazy";
    frame.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;

    const essayTitle = document.createElement("a");
    essayTitle.href = essay.url;
    essayTitle.target = "_blank";
    essayTitle.rel = "noopener noreferrer";
    essayTitle.className = "related-movie-essay-title";
    essayTitle.textContent = essay.title;

    const byline = document.createElement("p");
    byline.className = "related-movie-essay-byline";
    byline.textContent = `Video essay by ${essay.channelTitle || "YouTube"}`;
    section.append(frame, essayTitle, byline);
    return section;
  }

  return null;
}

// Builds the streaming, rental, purchase, and TMDB watch-link section for a detail card.
function createProviderSection(movie) {
  const providerInfo = movie.providerInfo;

  if (providerInfo === undefined && !movie.providerInfoLoading) {
    return null;
  }

  const section = document.createElement("div");
  section.className = "related-movie-providers";
  const providerRow = document.createElement("p");
  section.append(providerRow);

  if (movie.providerInfoLoading) {
    providerRow.textContent = "Checking streaming availability...";
    return section;
  }

  if (providerInfo === null) {
    providerRow.textContent = "Streaming availability could not be loaded right now.";
    return section;
  }

  const groups = [
    ["Stream on", providerInfo.streaming],
    ["Rent or buy on", [...(providerInfo.rent || []), ...(providerInfo.buy || [])]]
  ]
    .map(([label, names]) => [label, [...new Set(Array.isArray(names) ? names : [])]])
    .filter(([, names]) => names.length);

  if (!groups.length) {
    providerRow.textContent = "Streaming availability not found for this title.";
    return section;
  }

  providerRow.remove();
  groups.forEach(([label, names]) => {
    const row = document.createElement("p");
    const heading = document.createElement("strong");
    heading.textContent = `${label}: `;
    row.append(heading, names.join(", "));
    section.append(row);
  });

  const credit = document.createElement("p");
  credit.className = "field-hint";
  credit.textContent = "US streaming data from JustWatch.";
  section.append(credit);

  if (movie.tmdbWatchUrl) {
    const link = document.createElement("a");
    link.href = movie.tmdbWatchUrl;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "related-movie-provider-link";
    link.textContent = "View full streaming options on TMDB";
    section.append(link);
  }

  return section;
}

// Opens the related-results modal and records where focus should return.
function openRelatedResults(returnFocusElement = genreActorInput) {
  relatedResultsReturnFocus = returnFocusElement || genreActorInput;
  relatedHistory = [];
  lastHiddenMovie = null;
  relatedResultsModal.hidden = false;
  document.body.classList.add("search-open");
}

// Closes the related-results modal, drops any request still running, and restores focus.
function closeRelatedResults() {
  if (relatedController) {
    relatedController.abort();
    relatedController = null;
    setRelatedLoading(false);
  }

  relatedHistory = [];
  lastHiddenMovie = null;
  relatedResultsModal.hidden = true;
  resetRelatedView();
  document.body.classList.remove("search-open");
  updatePickSearchButtonState();

  const returnTarget = relatedResultsReturnFocus?.hidden
    ? pickSearchButton
    : relatedResultsReturnFocus;
  returnTarget?.focus();
}

// Shows a page-level message, or clears it when the text is empty.
function showSiteNotice(text) {
  isRecoveryPromptShown = false;
  siteNoticeAction.hidden = true;
  siteNoticeText.textContent = text;
  siteNotice.classList.toggle("is-visible", Boolean(text));
  siteNoticeDismiss.hidden = !text;
}

// Gently reminds people who could be locked out that they have no recovery codes left.
function renderRecoveryPrompt() {
  const user = authState.user;
  const isNeeded = Boolean(user?.hasPassword && user.recoveryCodesRemaining === 0);

  if (!isNeeded) {
    if (isRecoveryPromptShown) {
      showSiteNotice("");
    }
    return;
  }

  if (siteNoticeText.textContent || readTabStorage(CODES_PROMPT_KEY)) {
    return;
  }

  showSiteNotice(
    "You have no recovery codes. Make a set so you can get back in if you forget your password."
  );
  isRecoveryPromptShown = true;
  siteNoticeAction.hidden = false;
}

// Loads which optional sign-in features this server has turned on.
async function loadSiteConfig() {
  try {
    const response = await fetch("/api/site-config");
    const data = await readJsonResponse(response);

    if (response.ok) {
      siteConfig = {
        googleEnabled: Boolean(data.googleEnabled),
        inviteRequired: Boolean(data.inviteRequired)
      };
    }
  } catch (error) {
    // Without a config the form still works and offers the invite field as optional.
  }

  renderAccountState();
}

// Shows the outcome of a Google redirect once, then removes the code from the address bar.
async function handleAuthRedirect() {
  const url = new URL(window.location.href);
  const code = url.searchParams.get("auth");

  const step = readTabStorage(REAUTH_STEP_KEY);
  writeTabStorage(REAUTH_STEP_KEY, "");

  if (code === null) {
    return;
  }

  url.searchParams.delete("auth");
  history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);

  const message = Object.hasOwn(AUTH_RESULT_MESSAGES, code)
    ? AUTH_RESULT_MESSAGES[code]
    : AUTH_RESULT_MESSAGES["google-failed"];

  await Promise.all([authStateReady, siteConfigReady]);

  if (code === "google-ok") {
    showSiteNotice(
      authState.user
        ? message
        : "Google sign-in finished, but this browser didn't stay signed in. Check that cookies are allowed, then try again."
    );
    return;
  }

  if (code === "google-cancelled" && !step) {
    showSiteNotice(message);
    return;
  }

  if (authState.user) {
    isReauthConfirmed = code === "google-reauth";
    await openAccountData(accountButton, message);
    openAccountDataStep(step);
    return;
  }

  if (code === "google-invite-required") {
    setAccountMode("register");
    openAccountModal(accountButton, { message, focusElement: accountInviteCode });
    return;
  }

  openAccountModal(accountButton, { message });
}

// Asks the server for a Google sign-in address, then sends the browser there.
async function startGoogleAuth(mode, step = "") {
  const isLogin = mode === "login";
  const statusElement = isLogin ? accountStatus : accountDataStatus;
  const startButton = document.activeElement;

  if (isAuthLoading || isAccountDataLoading) {
    return;
  }

  const inviteCode = accountInviteCode.value.trim();
  const body = { mode };

  if (isLogin && accountMode === "register") {
    if (siteConfig.inviteRequired && !inviteCode) {
      accountStatus.textContent = "Enter your invite code first, then continue with Google.";
      accountInviteCode.focus();
      return;
    }

    if (inviteCode) {
      body.inviteCode = inviteCode;
    }
  }

  statusElement.textContent = "Opening Google...";
  setAuthLoading(true);
  setAccountDataLoading(true);

  try {
    const data = await sendJsonRequest("/api/auth/google/start", "POST", body);
    const destination = new URL(data.authorizationUrl);

    if (!["https:", "http:"].includes(destination.protocol)) {
      throw new Error("Google sign-in didn't start. Please try again.");
    }

    writeTabStorage(REAUTH_STEP_KEY, step);
    window.location.assign(destination.href);
  } catch (error) {
    statusElement.textContent = getErrorMessage(error);
  } finally {
    setAuthLoading(false);
    setAccountDataLoading(false);
    startButton?.focus();
  }
}

// Opens the account modal for signed-out users or toggles the account menu for signed-in users.
function handleAccountButtonClick() {
  if (!authState.user) {
    openAccountModal(accountButton);
    return;
  }

  if (accountMenu.hidden) {
    openAccountMenu();
  } else {
    closeAccountMenu();
  }
}

// Opens the signed-in account menu and focuses one of its items.
function openAccountMenu(itemIndex = 0) {
  accountMenu.hidden = false;
  accountButton.setAttribute("aria-expanded", "true");
  focusAccountMenuItem(itemIndex);
}

// Closes the signed-in account menu and updates ARIA state.
function closeAccountMenu() {
  accountMenu.hidden = true;

  if (authState.user) {
    accountButton.setAttribute("aria-expanded", "false");
  }
}

// Moves focus within the account menu while keeping one item in the tab order.
function focusAccountMenuItem(itemIndex) {
  accountMenuItems.forEach((item, index) => {
    item.tabIndex = index === itemIndex ? 0 : -1;
  });
  accountMenuItems[itemIndex].focus();
}

// Handles arrows, Home, End, and Tab inside the account menu.
function handleAccountMenuKeydown(event) {
  const currentIndex = accountMenuItems.indexOf(document.activeElement);
  const lastIndex = accountMenuItems.length - 1;
  const targets = {
    ArrowDown: currentIndex === lastIndex ? 0 : currentIndex + 1,
    ArrowUp: currentIndex <= 0 ? lastIndex : currentIndex - 1,
    Home: 0,
    End: lastIndex
  };

  if (event.key === "Tab") {
    // Focus moves to the button first so Tab continues from there, not from a hidden item.
    accountButton.focus();
    closeAccountMenu();
    return;
  }

  if (event.key in targets) {
    event.preventDefault();
    focusAccountMenuItem(targets[event.key]);
  }
}

// Gives a tab list click and arrow-key behaviour.
function setUpTabs(tabs, onSelect) {
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => onSelect(tab));
    tab.addEventListener("keydown", (event) => {
      const targets = {
        ArrowRight: (index + 1) % tabs.length,
        ArrowLeft: (index - 1 + tabs.length) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };

      if (event.key in targets) {
        event.preventDefault();
        tabs[targets[event.key]].focus();
        onSelect(tabs[targets[event.key]]);
      }
    });
  });
}

// Marks one tab selected and points its panel at it.
function markActiveTab(tabs, activeTab, panel) {
  tabs.forEach((tab) => {
    const isActive = tab === activeTab;
    tab.classList.toggle("is-active", isActive);
    tab.setAttribute("aria-selected", String(isActive));
    tab.tabIndex = isActive ? 0 : -1;
  });
  panel.setAttribute("aria-labelledby", activeTab.id);
}

// Shows the Want to Watch action only while one recommendation is open.
function renderWantWatchButton() {
  const hasSelectedMovie = Boolean(selectedRelatedMovie);
  wantWatchButton.hidden = !hasSelectedMovie;
  wantWatchButton.disabled = !hasSelectedMovie || isFeedbackLoading;
  wantWatchButton.textContent = isFeedbackLoading ? "Saving..." : "Want to Watch";
}

// Saves the currently selected recommendation to the signed-in user's watchlist.
async function handleWantToWatch() {
  if (isFeedbackLoading || !selectedRelatedMovie) {
    return;
  }

  const movie = selectedRelatedMovie;
  const canSave = await requireSignedIn({
    message: "Log in to save this to your watch list.",
    returnFocusElement: wantWatchButton,
    statusElement: relatedResultsStatus
  });

  if (!canSave) {
    return;
  }

  setFeedbackLoading(true);
  let message;

  try {
    await saveMovieFeedback(movie, "want_to_watch", "recommendation");
    message = `${movie.title} is saved to your watch list.`;
  } catch (error) {
    message = getErrorMessage(error);
  } finally {
    setFeedbackLoading(false);
  }

  if (selectedRelatedMovie === movie) {
    relatedResultsStatus.textContent = message;
    wantWatchButton.focus();
  }
}

// Opens the watchlist page after requiring a signed-in account.
async function openWatchlist(returnFocusElement = accountButton, options = {}) {
  const canOpen = await requireSignedIn({
    message: "Log in to see your watch list.",
    returnFocusElement
  });

  if (!canOpen) {
    return;
  }

  watchlistReturnFocus = returnFocusElement || accountButton;
  homeView.hidden = true;
  watchlistPage.hidden = false;
  document.body.classList.add("watchlist-view");
  document.title = "Watch List | Need a Movie Rec?";
  updateLibraryBodyLock();

  if (options.updateHistory !== false && window.location.hash !== "#watchlist") {
    history.pushState({ view: "watchlist" }, "", "#watchlist");
  }

  window.scrollTo({ top: 0, left: 0 });
  if (accountModal.hidden && recoveryCodesModal.hidden) {
    watchlistTitle.focus();
  }
  watchlistFilter.value = "";
  setWatchlistView("queue");
}

// Continues to the watchlist after signing in, when its address or nav link led to the login prompt.
function openRequestedWatchlist() {
  if (window.location.hash === "#watchlist") {
    openWatchlist(accountButton, { updateHistory: false });
  } else if (accountReturnFocus === siteNavWatchlist) {
    openWatchlist(siteNavWatchlist);
  }
}

// Closes the watchlist page, restores the home view, and optionally updates history.
function closeWatchlist(options = {}) {
  closeMovieFeedbackModal({ preserveFocus: true });
  watchlistLoadId += 1;
  watchlistPage.hidden = true;
  homeView.hidden = false;
  document.body.classList.remove("watchlist-view");
  document.title = "Need a Movie Rec?";
  watchlistStatus.textContent = "";
  watchlistMovies = [];
  clearWatchlistPick();
  watchlistGrid.replaceChildren();
  updateLibraryBodyLock();

  let isHome = !window.location.hash;

  if (options.updateHistory && history.state?.view === "watchlist") {
    // Stepping back over the entry made on opening keeps the back button from reopening the page.
    history.go(-(readBackStepDepth() + 1));
    isHome = true;
  } else if (options.updateHistory && window.location.hash === "#watchlist") {
    isHome = true;
    history.replaceState(
      { view: "home" },
      "",
      `${window.location.pathname}${window.location.search}`
    );
  }

  // A section link in the address bar already says where to go.
  if (isHome) {
    window.scrollTo({ top: 0, left: 0 });
    watchlistReturnFocus?.focus();
  }
}

// Closes the frontmost window and reports whether there was one.
function closeTopModal() {
  const top = LAYERED_MODALS.find(([modal]) => !modal.hidden);
  top?.[1]();
  return Boolean(top);
}

// Counts what the back button should undo: open windows, plus earlier views inside the results.
function countBackSteps() {
  return LAYERED_MODALS.filter(([modal]) => !modal.hidden).length + relatedHistory.length;
}

// Reads how many open windows the current history entry stands for.
function readBackStepDepth() {
  return Number(history.state?.layer) || 0;
}

// Gives each newly opened layer a history entry. Entries left by closed layers are reused.
function syncBackSteps() {
  if (window.location.href !== backStepHref) {
    backStepHref = window.location.href;
    backStepDepth = readBackStepDepth();
  }

  while (backStepDepth < countBackSteps()) {
    backStepDepth += 1;
    history.pushState({ ...history.state, layer: backStepDepth }, "");
  }
}

// Turns one step back into one closed layer, skipping entries whose layer was already closed.
function handleBackStep() {
  const depth = readBackStepDepth();
  const isStepBack = window.location.href === backStepHref && depth < backStepDepth;
  backStepHref = window.location.href;
  backStepDepth = depth;

  if (!isStepBack) {
    return;
  }

  const openCount = countBackSteps();

  if (relatedHistory.length && LAYERED_MODALS.find(([modal]) => !modal.hidden)[0] === relatedResultsModal) {
    goBackInRelated();
  } else {
    closeTopModal();
  }

  const remaining = countBackSteps();

  if (remaining > depth) {
    // The recovery codes window stays open until its codes are saved.
    syncBackSteps();
    return;
  }

  const target = openCount ? remaining : -1;

  if (target < depth) {
    backStepDepth = Math.max(target, 0);
    history.go(target - depth);
  }
}

// Applies the correct page view when the URL hash changes.
function syncViewFromLocation() {
  if (window.location.hash === "#watchlist") {
    if (watchlistPage.hidden) {
      openWatchlist(accountButton, { updateHistory: false });
    }
    return;
  }

  if (!watchlistPage.hidden) {
    closeWatchlist({ updateHistory: false });
  }
}

// Switches the watch list page between movies to watch and history.
function setWatchlistView(view) {
  watchlistView = view === "history" ? "history" : "queue";
  markActiveTab(
    watchlistTabs,
    watchlistTabs.find((tab) => tab.dataset.watchlistView === watchlistView),
    watchlistPanel
  );
  watchlistPickButton.hidden = watchlistView !== "queue";
  watchlistSort.options[0].textContent =
    watchlistView === "queue" ? "Recently added" : "Recently updated";
  clearWatchlistPick();
  loadWatchlist();
}

// Loads the records for the current watch list view and ignores answers that arrive late.
async function loadWatchlist() {
  const loadId = (watchlistLoadId += 1);
  const isQueue = watchlistView === "queue";
  watchlistMovies = [];
  isShowingSavedCopy = false;
  watchlistGrid.replaceChildren();
  watchlistPickButton.disabled = true;
  watchlistStatus.textContent = isQueue ? "Loading watch list..." : "Loading history...";

  try {
    const movies = await fetchMovieFeedback(
      isQueue ? "want_to_watch" : "watched,liked,disliked"
    );

    if (loadId !== watchlistLoadId) {
      return;
    }

    watchlistMovies = movies;
    renderWatchlist();
  } catch (error) {
    const saved = error instanceof TypeError ? await readSavedLibrary() : null;

    if (loadId !== watchlistLoadId) {
      return;
    }

    if (saved && saved.user.id === authState.user?.id) {
      isShowingSavedCopy = true;
      watchlistMovies = (isQueue ? saved.queue : saved.history).map((movie) => ({
        ...movie,
        posterUrl: getSavedPosterUrl(movie.posterUrl)
      }));
      renderWatchlist();
      return;
    }

    watchlistStatus.textContent = getErrorMessage(error);
    watchlistGrid.replaceChildren(createSmallButton("Try again", loadWatchlist));
  }
}

// Returns the loaded movies after the title filter and sort order are applied.
function getVisibleWatchlistMovies() {
  const query = watchlistFilter.value.trim().toLowerCase();
  const movies = watchlistMovies.filter((movie) =>
    String(movie.title).toLowerCase().includes(query)
  );
  const byTitle = (first, second) =>
    String(first.title).localeCompare(String(second.title), undefined, { numeric: true });

  if (watchlistSort.value === "title") {
    return movies.sort(byTitle);
  }

  if (watchlistSort.value === "year") {
    return movies.sort(
      (first, second) =>
        Number(second.year || 0) - Number(first.year || 0) || byTitle(first, second)
    );
  }

  const dateKey = watchlistView === "queue" ? "createdAt" : "updatedAt";
  return movies.sort(
    (first, second) =>
      String(second[dateKey] || "").localeCompare(String(first[dateKey] || "")) ||
      Number(second.id) - Number(first.id)
  );
}

// Renders the visible cards with an optional message ahead of the count.
function renderWatchlist(message = "") {
  const movies = getVisibleWatchlistMovies();
  const total = watchlistMovies.length;
  const isQueue = watchlistView === "queue";
  let summary = `${total} movie${total === 1 ? "" : "s"}.`;

  if (!total) {
    summary = isQueue
      ? "Your watch list is empty. Choose Want to Watch on any suggestion to add it."
      : "Nothing here yet. Movies you mark as watched, liked, or disliked show up here.";
  } else if (!movies.length) {
    summary = `No titles match "${watchlistFilter.value.trim()}".`;
  } else if (movies.length < total) {
    summary = `${movies.length} of ${total} movies.`;
  } else if (total >= FEEDBACK_FETCH_LIMIT) {
    summary = `Showing your ${total} most recent movies.`;
  }

  if (isShowingSavedCopy) {
    summary += " This is the copy saved on this device. Connect to make changes.";
  }

  watchlistStatus.textContent = [message, summary].filter(Boolean).join(" ");
  watchlistPickButton.disabled = !movies.length || isFeedbackLoading;
  watchlistGrid.replaceChildren(...movies.map(createWatchlistCard));
}

// Creates one watch list card with its poster, title, and the actions for its view.
function createWatchlistCard(movie) {
  const card = document.createElement("article");
  card.className = "watchlist-card";
  const label = formatMovieTitle(movie);
  const isQueue = watchlistView === "queue";

  const openButton = document.createElement("button");
  openButton.type = "button";
  openButton.className = "watchlist-movie-button";
  openButton.setAttribute(
    "aria-label",
    `${label}: ${isQueue ? "add your reaction" : "change your reaction"}`
  );
  openButton.addEventListener("click", () => openMovieFeedbackModal(movie, openButton));

  const poster = document.createElement("span");
  poster.className = "watchlist-poster";
  poster.append(createPosterArt(movie));
  openButton.append(poster);

  const title = document.createElement("h2");
  title.className = "watchlist-card-title";
  title.textContent = label;

  // A saved copy is for reading, so its cards drop every control that needs the server.
  if (isShowingSavedCopy) {
    const frame = document.createElement("div");
    frame.className = "watchlist-movie-button";
    frame.append(poster);
    card.append(frame, title);

    if (!isQueue) {
      const reaction = document.createElement("p");
      reaction.className = "watchlist-card-status";
      reaction.textContent = [
        HISTORY_STATUS_LABELS[movie.status] || "Watched",
        movie.rating ? `${movie.rating} out of 5` : ""
      ]
        .filter(Boolean)
        .join(", ");
      card.append(reaction);
    }

    return card;
  }

  const actions = document.createElement("div");
  actions.className = "watchlist-card-actions";

  if (isQueue) {
    actions.append(
      createSmallButton("Watched", () => moveWatchlistMovie(movie, "watched"), `Watched: ${label}`)
    );
  }

  actions.append(
    createSmallButton("Remove", () => removeWatchlistMovie(movie), `Remove ${label}`)
  );
  card.append(openButton, title);

  if (!isQueue) {
    const reaction = document.createElement("p");
    reaction.className = "watchlist-card-status";
    reaction.textContent = HISTORY_STATUS_LABELS[movie.status] || "Watched";
    card.append(
      reaction,
      createRatingGroup(movie, movie.rating, (rating) => scheduleRatingSave(movie, rating))
    );
  }

  card.append(actions);
  return card;
}

// Creates a 1 to 5 star radio group with a Clear button, usable by mouse, keyboard, and screen reader.
function createRatingGroup(movie, value, onChange) {
  ratingGroupCount += 1;
  const groupName = `movie-rating-${ratingGroupCount}`;
  const group = document.createElement("fieldset");
  group.className = "star-rating";

  const legend = document.createElement("legend");
  legend.className = "sr-only";
  legend.textContent = `Your rating for ${formatMovieTitle(movie)}`;

  const stars = document.createElement("div");
  stars.className = "star-options";
  const clearButton = createSmallButton(
    "Clear",
    () => {
      stars.querySelectorAll("input").forEach((radio) => {
        radio.checked = false;
      });
      paint(null);
      stars.querySelector("input").focus();
      onChange(null);
    },
    `Clear rating for ${formatMovieTitle(movie)}`
  );
  clearButton.classList.add("star-clear");

  // Fills every star up to the chosen one.
  function paint(rating) {
    Array.from(stars.children).forEach((option, index) => {
      option.classList.toggle("is-filled", index < (rating || 0));
    });
    clearButton.hidden = !rating;
  }

  for (let rating = 1; rating <= 5; rating += 1) {
    const option = document.createElement("label");
    option.className = "star-option";

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = groupName;
    radio.value = String(rating);
    radio.checked = rating === Number(value);
    radio.addEventListener("change", () => {
      paint(rating);
      onChange(rating);
    });

    const text = document.createElement("span");
    text.className = "sr-only";
    text.textContent = rating === 1 ? "1 star" : `${rating} stars`;

    option.append(radio, createStarIcon(), text);
    stars.append(option);
  }

  paint(Number(value) || null);
  group.append(legend, stars, clearButton);
  return group;
}

// Draws one star outline that CSS fills when it is part of the rating.
function createStarIcon() {
  const namespace = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(namespace, "svg");
  icon.setAttribute("viewBox", "0 0 24 24");
  icon.setAttribute("aria-hidden", "true");
  icon.setAttribute("focusable", "false");

  const shape = document.createElementNS(namespace, "polygon");
  shape.setAttribute(
    "points",
    "12,2.5 14.9,8.9 21.9,9.7 16.7,14.4 18.1,21.3 12,17.8 5.9,21.3 7.3,14.4 2.1,9.7 9.1,8.9"
  );
  icon.append(shape);
  return icon;
}

// Waits briefly before saving a rating, since arrow keys pass through each star.
function scheduleRatingSave(movie, rating) {
  const pending = ratingTimers.get(movie.id);
  const previous = pending ? pending.previous : movie.rating;
  window.clearTimeout(pending?.timer);
  movie.rating = rating;

  // Sends the newest rating and rolls the card back if it cannot be saved.
  const save = async () => {
    window.clearTimeout(ratingTimers.get(movie.id)?.timer);
    ratingTimers.delete(movie.id);

    try {
      await saveMovieFeedback(movie, movie.status, "watchlist", { rating });

      if (watchlistMovies.includes(movie)) {
        watchlistStatus.textContent = rating
          ? `Rated ${rating} out of 5: ${movie.title}.`
          : `Cleared your rating for ${movie.title}.`;
      }
    } catch (error) {
      if (ratingTimers.has(movie.id)) {
        return;
      }

      movie.rating = previous;

      if (watchlistMovies.includes(movie)) {
        renderWatchlist(`Your rating wasn't saved. ${getErrorMessage(error)}`);
      }
    }
  };

  ratingTimers.set(movie.id, {
    previous,
    save,
    timer: window.setTimeout(save, RATING_SAVE_DELAY)
  });
}

// Changes a movie's status and takes it out of the current view when it no longer belongs.
async function moveWatchlistMovie(movie, status, options = {}) {
  if (isFeedbackLoading) {
    return false;
  }

  const label = formatMovieTitle(movie);
  const cardIndex = getVisibleWatchlistMovies().indexOf(movie);
  setFeedbackLoading(true);
  let isSaved = false;
  let message;

  try {
    await ratingTimers.get(movie.id)?.save();
    const saved = await saveMovieFeedback(movie, status, "watchlist", options);
    const staysHere = (status === "want_to_watch") === (watchlistView === "queue");

    if (staysHere) {
      Object.assign(movie, saved);
    } else {
      watchlistMovies = watchlistMovies.filter((item) => item !== movie);
    }

    message =
      status === "want_to_watch"
        ? `${label} is back on your watch list.`
        : `${label} is in your history as ${HISTORY_STATUS_LABELS[status].toLowerCase()}.`;
    isSaved = true;
  } catch (error) {
    message = getErrorMessage(error);
  } finally {
    setFeedbackLoading(false);
  }

  if (isSaved) {
    clearWatchlistPick();
    renderWatchlist(message);

    if (movieFeedbackModal.hidden) {
      focusWatchlistCard(cardIndex);
    }
    return { cardIndex };
  }

  (movieFeedbackModal.hidden ? watchlistStatus : movieFeedbackStatus).textContent = message;
  return false;
}

// Focuses the card now sitting where the last one was, or the closest thing left.
function focusWatchlistCard(cardIndex) {
  const cards = watchlistGrid.children;
  const card = cards[Math.min(Math.max(cardIndex, 0), cards.length - 1)];
  (card?.querySelector("button") || watchlistTitle).focus();
}

// Removes a movie from the watch list or history.
async function removeWatchlistMovie(movie) {
  if (isFeedbackLoading) {
    return;
  }

  const label = formatMovieTitle(movie);
  const cardIndex = getVisibleWatchlistMovies().indexOf(movie);
  setFeedbackLoading(true);
  watchlistStatus.textContent = `Removing ${label}...`;

  try {
    window.clearTimeout(ratingTimers.get(movie.id)?.timer);
    ratingTimers.delete(movie.id);
    await deleteMovieFeedback(movie);
    watchlistMovies = watchlistMovies.filter((item) => item !== movie);
    setFeedbackLoading(false);
    clearWatchlistPick();
    renderWatchlist(`Removed ${label}.`);
  } catch (error) {
    setFeedbackLoading(false);
    watchlistStatus.textContent = getErrorMessage(error);
  }

  focusWatchlistCard(cardIndex);
}

// Picks one movie from the visible list, going through all of them before repeating.
function pickWatchlistMovie() {
  const movies = getVisibleWatchlistMovies();

  if (!movies.length) {
    return;
  }

  let choices = movies.filter((movie) => !watchlistPickedIds.has(movie.id));

  if (!choices.length) {
    const lastPicked = [...watchlistPickedIds].pop();
    watchlistPickedIds = new Set();
    choices = movies.filter((movie) => movies.length === 1 || movie.id !== lastPicked);
  }

  const movie = choices[Math.floor(Math.random() * choices.length)];
  watchlistPickedIds.add(movie.id);

  const poster = document.createElement("div");
  poster.className = "watchlist-poster";
  poster.append(createPosterArt(movie));

  const copy = document.createElement("div");
  copy.className = "watchlist-pick-copy";

  const label = document.createElement("p");
  label.className = "movie-fit-label";
  label.textContent = "Tonight, watch:";

  const title = document.createElement("h2");
  title.textContent = formatMovieTitle(movie);

  const actions = document.createElement("div");
  actions.className = "watchlist-pick-actions";

  if (!isShowingSavedCopy) {
    actions.append(
      createSmallButton(
        "Watched",
        () => moveWatchlistMovie(movie, "watched"),
        `Watched: ${formatMovieTitle(movie)}`
      )
    );
  }

  if (movie.tmdbUrl && !isShowingSavedCopy) {
    actions.append(createExternalLinkButton(movie.tmdbUrl, "TMDB"));
  }

  copy.append(label, title, actions);
  watchlistPick.replaceChildren(poster, copy);
  watchlistPick.hidden = false;
  watchlistPickButton.textContent = "Pick another";
  watchlistStatus.textContent = `Tonight, watch ${formatMovieTitle(movie)}.`;
}

// Hides the chosen movie and resets the picker button.
function clearWatchlistPick() {
  watchlistPick.hidden = true;
  watchlistPick.replaceChildren();
  watchlistPickedIds = new Set();
  watchlistPickButton.textContent = "Pick one for me";
}

// Opens the feedback modal for a saved movie and prepares focus restoration.
function openMovieFeedbackModal(movie, returnFocusElement) {
  const isQueue = watchlistView === "queue";
  selectedWatchlistMovie = movie;
  movieFeedbackReturnFocus = returnFocusElement || watchlistTitle;
  movieFeedbackTitle.textContent = formatMovieTitle(movie);
  movieFeedbackStatus.textContent = "";
  movieFeedbackBody.replaceChildren(createMovieFeedbackSummary(movie, isQueue));
  movieRequeueButton.hidden = isQueue;
  dialogRating = null;

  // History cards already carry their own rating, so only new reactions ask for one here.
  if (isQueue) {
    const label = document.createElement("p");
    label.textContent = "Rate it (optional)";
    movieFeedbackRating.replaceChildren(
      label,
      createRatingGroup(movie, null, (rating) => {
        dialogRating = rating;
      })
    );
  } else {
    movieFeedbackRating.replaceChildren();
  }

  movieFeedbackModal.hidden = false;
  updateLibraryBodyLock();
  movieLikedButton.focus();
}

// Closes the feedback modal and clears the selected movie.
function closeMovieFeedbackModal(options = {}) {
  if (movieFeedbackModal.hidden) {
    return;
  }

  movieFeedbackModal.hidden = true;
  movieFeedbackStatus.textContent = "";
  movieFeedbackBody.replaceChildren();
  movieFeedbackRating.replaceChildren();
  selectedWatchlistMovie = null;
  updateLibraryBodyLock();

  if (!options.preserveFocus) {
    movieFeedbackReturnFocus?.focus();
  }
}

// Builds the poster and helper copy shown inside the feedback modal.
function createMovieFeedbackSummary(movie, isQueue) {
  const summary = document.createElement("div");
  summary.className = "movie-feedback-summary";

  const poster = document.createElement("div");
  poster.className = "watchlist-poster";
  poster.append(createPosterArt(movie));

  const copy = document.createElement("p");
  copy.textContent = isQueue
    ? "How was it? Liked and Didn't Like also shape your suggestions."
    : `Saved as ${(HISTORY_STATUS_LABELS[movie.status] || "Watched").toLowerCase()}. Choose again to change it.`;

  summary.append(poster, copy);
  return summary;
}

// Saves the reaction chosen in the feedback modal, along with a rating if one was given.
async function handleWatchlistFeedback(status) {
  if (isFeedbackLoading || !selectedWatchlistMovie) {
    return;
  }

  movieFeedbackStatus.textContent = "Saving...";
  const options = dialogRating ? { rating: dialogRating } : {};
  const result = await moveWatchlistMovie(selectedWatchlistMovie, status, options);

  if (result) {
    closeMovieFeedbackModal({ preserveFocus: true });
    focusWatchlistCard(result.cardIndex);
  }
}

// Opens the taste-profile modal after requiring a signed-in account.
async function openTasteProfile(returnFocusElement = accountButton) {
  const canOpen = await requireSignedIn({
    message: "Log in to see your taste profile.",
    returnFocusElement
  });

  if (!canOpen) {
    return;
  }

  tasteProfileReturnFocus = returnFocusElement || accountButton;
  tasteProfileModal.hidden = false;
  updateLibraryBodyLock();
  tasteProfileStatus.textContent = "Loading taste profile...";
  clearTasteLists();

  tasteProfileClose.focus();
  loadTasteProfile();
}

// Closes the taste-profile modal and clears its rendered lists.
function closeTasteProfile() {
  tasteProfileModal.hidden = true;
  tasteProfileStatus.textContent = "";
  clearTasteLists();
  updateLibraryBodyLock();
  tasteProfileReturnFocus?.focus();
}

// Empties every list in the taste-profile modal.
function clearTasteLists() {
  tasteProfileLikes.replaceChildren();
  tasteProfileDislikes.replaceChildren();
  tasteProfileHidden.replaceChildren();
}

// Loads liked, disliked, and Not interested movies for the taste-profile modal.
async function loadTasteProfile() {
  try {
    const [profile, hiddenData] = await Promise.all([
      sendJsonRequest("/api/profile", "GET"),
      sendJsonRequest("/api/movies/hidden", "GET")
    ]);
    const tasteProfile = profile.tasteProfile || {};

    renderTasteList(
      tasteProfileLikes,
      tasteProfile.liked,
      "No liked movies yet.",
      "your likes",
      deleteMovieFeedback
    );
    renderTasteList(
      tasteProfileDislikes,
      tasteProfile.disliked,
      "No disliked movies yet.",
      "your dislikes",
      deleteMovieFeedback
    );
    renderTasteList(
      tasteProfileHidden,
      hiddenData.hidden,
      "Nothing hidden from suggestions.",
      "Not interested",
      async (movie) => {
        await removeHiddenMovie(movie.tmdbId, true);
        sessionHiddenIds.delete(Number(movie.tmdbId));
      }
    );
    tasteProfileStatus.textContent = "These shape every suggestion you get.";
    return true;
  } catch (error) {
    tasteProfileStatus.textContent = getErrorMessage(error);
    clearTasteLists();
    return false;
  }
}

// Renders one taste-profile list with removable movie entries.
function renderTasteList(listElement, movies, emptyText, listName, removeMovie) {
  listElement.replaceChildren();

  if (!Array.isArray(movies) || !movies.length) {
    const emptyItem = document.createElement("li");
    emptyItem.className = "taste-profile-empty";
    emptyItem.textContent = emptyText;
    listElement.append(emptyItem);
    return;
  }

  movies.forEach((movie, index) => {
    const item = document.createElement("li");
    item.className = "taste-profile-item";

    const title = document.createElement("span");
    title.className = "taste-profile-movie-title";
    title.textContent = formatMovieTitle(movie);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "taste-profile-remove-button";
    removeButton.textContent = "x";
    removeButton.setAttribute(
      "aria-label",
      `Remove ${formatMovieTitle(movie)} from ${listName}`
    );
    removeButton.addEventListener("click", () =>
      removeTasteProfileMovie(movie, removeMovie, listElement, index)
    );

    item.append(title, removeButton);
    listElement.append(item);
  });
}

// Removes a movie from one taste list, refreshes the modal, and keeps focus nearby.
async function removeTasteProfileMovie(movie, removeMovie, listElement, index) {
  if (isFeedbackLoading) {
    return;
  }

  const movieTitle = formatMovieTitle(movie);
  setFeedbackLoading(true);
  tasteProfileStatus.textContent = `Removing ${movieTitle}...`;

  try {
    await removeMovie(movie);
    const didLoad = await loadTasteProfile();

    if (didLoad) {
      tasteProfileStatus.textContent = `Removed ${movieTitle}.`;
    }
  } catch (error) {
    tasteProfileStatus.textContent = getErrorMessage(error);
  } finally {
    setFeedbackLoading(false);
  }

  if (!tasteProfileModal.hidden) {
    const buttons = listElement.querySelectorAll("button");
    (buttons[Math.min(index, buttons.length - 1)] || tasteProfileClose).focus();
  }
}

// Fetches saved movie feedback records for one status or a comma list of them.
async function fetchMovieFeedback(status) {
  const params = new URLSearchParams({ status, limit: FEEDBACK_FETCH_LIMIT });
  const data = await sendJsonRequest(`/api/movies/feedback?${params}`, "GET");
  return Array.isArray(data.feedback) ? data.feedback : [];
}

// Saves or updates one movie feedback record; a rating is sent only when it was set or cleared.
async function saveMovieFeedback(movie, status, source, options = {}) {
  const data = await sendJsonRequest("/api/movies/feedback", "POST", {
    ...createMovieFeedbackPayload(movie, status, source),
    ...("rating" in options ? { rating: options.rating } : {})
  });
  scheduleLibrarySave();
  return data.feedback;
}

// Saves a direct liked or disliked signal from the inline tuner to the user's taste profile.
async function handleTasteFeedback(status) {
  if (isFeedbackLoading || !selectedTasteMovie) {
    return;
  }

  const actionButton = status === "liked" ? tasteLikedButton : tasteDislikedButton;
  const canSave = await requireSignedIn({
    message: "Log in to add this movie to your taste profile.",
    returnFocusElement: actionButton,
    statusElement: tasteTunerStatus
  });

  if (!canSave) {
    return;
  }

  const movieTitle = formatMovieTitle(selectedTasteMovie);
  setFeedbackLoading(true);
  tasteTunerStatus.textContent = `Saving ${movieTitle}...`;

  try {
    await saveMovieFeedback(selectedTasteMovie, status, "taste_tuner");
    tasteTunerStatus.textContent = `${movieTitle} was added to your ${
      status === "liked" ? "Likes" : "Dislikes"
    }.`;
    selectedTasteMovie = null;
    renderTasteMovieSelection();
    tasteMovieSearchInput.focus();
  } catch (error) {
    tasteTunerStatus.textContent = getErrorMessage(error);
  } finally {
    setFeedbackLoading(false);
  }

  if (selectedTasteMovie) {
    actionButton.focus();
  }
}

// Deletes one saved movie feedback record by the strongest identifier available.
async function deleteMovieFeedback(movie) {
  const params = new URLSearchParams();

  if (movie.id) {
    params.set("id", movie.id);
  } else {
    const tmdbId = getMovieTmdbId(movie);

    if (tmdbId) {
      params.set("tmdbId", tmdbId);
    } else {
      params.set("title", movie.title || "");
      params.set("year", movie.year || "");
    }
  }

  const data = await sendJsonRequest(`/api/movies/feedback?${params}`, "DELETE");
  scheduleLibrarySave();
  return data;
}

// Converts a movie object into the feedback payload shape expected by the server.
function createMovieFeedbackPayload(movie, status, source) {
  return {
    tmdbId: getMovieTmdbId(movie),
    title: movie.title || "",
    year: movie.year || "",
    posterUrl: movie.posterUrl || "",
    tmdbUrl: movie.tmdbUrl || "",
    status,
    source
  };
}

// Extracts a TMDB id from recommendation, feedback, or picker movie shapes without confusing database ids for TMDB ids.
function getMovieTmdbId(movie) {
  if (movie?.tmdbId || movie?.tmdb_id) {
    return movie.tmdbId || movie.tmdb_id;
  }

  if (movie?.status || movie?.createdAt || movie?.updatedAt) {
    return "";
  }

  return movie?.id || "";
}

// Ensures the user is signed in before opening account-only features.
async function requireSignedIn({ message, returnFocusElement, statusElement } = {}) {
  await authStateReady;

  if (authState.authConfigured === null) {
    await loadAuthState();
  }

  if (authState.user) {
    return true;
  }

  const statusMessage =
    authState.authConfigured === false
      ? "Accounts are not configured yet."
      : message || "Log in to use this feature.";

  if (statusElement) {
    statusElement.textContent = statusMessage;
  }

  if (authState.authConfigured !== false) {
    openAccountModal(returnFocusElement || accountButton, { message: statusMessage });
  } else if (!statusElement) {
    showSiteNotice(statusMessage);
  }

  return false;
}

// Applies the shared feedback-loading disabled state across watchlist, profile, and feedback controls.
function setFeedbackLoading(isLoading) {
  isFeedbackLoading = isLoading;
  renderWantWatchButton();
  [
    movieLikedButton,
    movieDislikedButton,
    movieWatchedButton,
    movieRequeueButton,
    tasteLikedButton,
    tasteDislikedButton,
    watchlistPickButton,
    ...watchlistPage.querySelectorAll(".small-button"),
    ...tasteProfileModal.querySelectorAll(".taste-profile-remove-button")
  ].forEach((button) => {
    button.disabled = isLoading;
  });
}

// Locks page scrolling while library modals are open.
function updateLibraryBodyLock() {
  document.body.classList.toggle(
    "library-open",
    [
      tasteProfileModal,
      movieFeedbackModal,
      accountDataModal,
      recoveryCodesModal,
      consentModal
    ].some((modal) => !modal.hidden)
  );
}

// Checks the current auth session and updates account UI state.
async function loadAuthState() {
  try {
    const data = await sendJsonRequest("/api/auth/me", "GET");

    authState = {
      authConfigured: Boolean(data.authConfigured),
      user: data.user || null
    };
    setServerReachable(true);
  } catch (error) {
    setServerReachable(!(error instanceof TypeError));

    // Without a connection, the last saved account stands in so its lists can still be read.
    const saved = error instanceof TypeError && isInstalledApp() ? await readSavedLibrary() : null;
    authState = {
      authConfigured: saved ? true : null,
      user: saved?.user || null
    };
    renderAccountState();
    return;
  }

  renderAccountState();

  if (authState.user) {
    scheduleLibrarySave();
  } else {
    clearSavedLibrary();
  }
}

// Refreshes the copy kept for offline reading, once a burst of changes settles. Browser tabs keep none.
function scheduleLibrarySave() {
  window.clearTimeout(librarySaveTimer);

  if (isInstalledApp()) {
    librarySaveTimer = window.setTimeout(saveLibrary, 1500);
  }
}

// Saves both lists together with whose they are, unless the account changed while they loaded.
async function saveLibrary() {
  const { user } = authState;

  if (!user) {
    return;
  }

  try {
    const saved = await readSavedLibrary();

    if (saved && saved.user.id !== user.id) {
      await clearSavedLibrary();
    }

    const [queue, history] = await Promise.all([
      fetchMovieFeedback("want_to_watch"),
      fetchMovieFeedback("watched,liked,disliked")
    ]);

    if (authState.user?.id === user.id) {
      await writeSavedLibrary({ user, savedAt: Date.now(), queue, history });
    }

    // Logging out while the copy was being written must still leave nothing behind.
    if (authState.user?.id !== user.id) {
      await clearSavedLibrary();
    }
  } catch (error) {
    // The previous copy stays until the next change or visit.
  }
}

// Catches up after a lost connection: the real account first, then a saved list on screen.
async function handleReconnect() {
  await loadAuthState();

  if (watchlistPage.hidden || !isShowingSavedCopy || !isServerReachable) {
    return;
  }

  if (authState.user) {
    clearWatchlistPick();
    loadWatchlist();
  } else if (authState.authConfigured) {
    closeWatchlist({ updateHistory: true });
  }
}

// Opens the account dialog and focuses the most useful control for the current auth state.
async function openAccountModal(returnFocusElement = accountButton, options = {}) {
  accountReturnFocus = returnFocusElement || accountButton;
  accountModal.hidden = false;
  document.body.classList.add("account-open");
  renderAccountState();

  if (options.message) {
    accountStatus.textContent = options.message;
  }

  const target = authState.user
    ? accountLogoutButton
    : options.focusElement || accountUsername;
  (target.disabled ? accountClose : target).focus();

  if (authState.authConfigured === null) {
    accountStatus.textContent = "Checking account...";
    await loadAuthState();

    if (!authState.user && authState.authConfigured !== false) {
      accountStatus.textContent =
        authState.authConfigured === null
          ? "We couldn't reach the account service. You can still try to log in."
          : options.message || "";
    }
  }
}

// Closes the account dialog and restores focus to the launcher.
function closeAccountModal() {
  accountModal.hidden = true;
  accountStatus.textContent = "";
  accountProfileStatus.textContent = "";
  document.body.classList.remove("account-open");

  if (accountMode === "reset") {
    resetForm.reset();
    setAccountMode("login");
  }

  // Signing in on the watch list address hides the launcher along with the home view.
  if (!watchlistPage.hidden && homeView.contains(accountReturnFocus)) {
    watchlistTitle.focus();
    return;
  }

  accountReturnFocus?.focus();
}

// Switches the account form between login, registration, and password reset.
function setAccountMode(mode, options = {}) {
  accountMode = ["register", "reset"].includes(mode) ? mode : "login";
  const isRegister = accountMode === "register";
  const isReset = accountMode === "reset";

  markActiveTab(
    accountModeButtons,
    accountModeButtons.find(
      (button) => button.dataset.authMode === (isRegister ? "register" : "login")
    ),
    accountAuthPanel
  );
  accountTabs.hidden = isReset;
  accountAuthPanel.hidden = isReset;
  resetForm.hidden = !isReset;
  forgotPasswordButton.hidden = isRegister;

  accountRegisterOnlyFields.forEach((field) => {
    field.hidden = !isRegister;
  });

  // An unknown config keeps the invite field available so sign-up is never blocked.
  accountInvite.hidden = !isRegister || siteConfig.inviteRequired === false;
  accountInviteCode.required = isRegister && siteConfig.inviteRequired === true;
  accountInviteLabel.textContent = siteConfig.inviteRequired
    ? "Invite code"
    : "Invite code (if you have one)";

  accountTitle.textContent = isRegister
    ? "Create account"
    : isReset
    ? "Reset password"
    : "Login";
  accountPassword.autocomplete = isRegister ? "new-password" : "current-password";

  if (isRegister) {
    accountPassword.setAttribute("minlength", "8");
  } else {
    accountPassword.removeAttribute("minlength");
  }

  if (!options.preserveStatus) {
    accountStatus.textContent = "";
  }

  updateAccountControlsDisabled();
}

// Renders signed-in versus signed-out account controls from the latest auth state.
function renderAccountState() {
  const user = authState.user;

  accountButton.textContent = user
    ? `Hi, ${shortenAccountName(getAccountDisplayName(user))}`
    : "Login / Create Account";
  accountButton.setAttribute("aria-haspopup", user ? "menu" : "dialog");

  if (user) {
    accountButton.setAttribute("aria-expanded", String(!accountMenu.hidden));
    accountButton.setAttribute("aria-controls", "account-menu");
  } else {
    accountButton.removeAttribute("aria-expanded");
    accountButton.removeAttribute("aria-controls");
  }

  accountSignedOut.hidden = Boolean(user);
  accountSignedIn.hidden = !user;
  googleSignin.hidden = !siteConfig.googleEnabled || authState.authConfigured === false;

  if (user) {
    accountTitle.textContent = "Account";
    accountGreeting.textContent = `Signed in as ${getAccountDisplayName(user)}.`;
  } else {
    setAccountMode(accountMode, { preserveStatus: true });
    closeAccountMenu();

    if (authState.authConfigured === false) {
      accountStatus.textContent = "Accounts are not configured yet.";
    }
  }

  renderAccountData();
  renderRecoveryPrompt();
  updateAccountControlsDisabled();
}

// Submits login or registration credentials and stores the returned user state.
async function handleAccountSubmit(event) {
  event.preventDefault();

  if (isAuthLoading) {
    return;
  }

  if (authState.authConfigured === false) {
    accountStatus.textContent = "Accounts are not configured yet.";
    return;
  }

  const isRegister = accountMode === "register";
  const username = accountUsername.value.trim();
  const password = accountPassword.value;

  if (!username || !password) {
    accountStatus.textContent = "Enter your username and password.";
    return;
  }

  const payload = { username, password };

  if (isRegister) {
    payload.displayName = accountDisplayName.value.trim();
    payload.inviteCode = accountInviteCode.value.trim();
  }

  let signedIn = false;
  setAuthLoading(true);
  accountStatus.textContent = isRegister ? "Creating account..." : "Logging in...";

  try {
    const data = await sendJsonRequest(
      `/api/auth/${isRegister ? "register" : "login"}`,
      "POST",
      payload
    );

    if (!data.user) {
      throw new Error("Account request finished without a user.");
    }

    authState = {
      authConfigured: true,
      user: data.user
    };
    accountForm.reset();
    renderAccountState();
    accountProfileStatus.textContent = isRegister ? "Account created." : "Logged in.";
    signedIn = true;
    showNewRecoveryCodes(data.recoveryCodes, "Your account is ready.");

    openRequestedWatchlist();
  } catch (error) {
    accountStatus.textContent = getErrorMessage(error);
  } finally {
    setAuthLoading(false);
    if (!accountModal.hidden && recoveryCodesModal.hidden) {
      (signedIn ? accountLogoutButton : accountPassword).focus();
    }
  }
}

// Trades a recovery code for a new password and the signed-in session that comes with it.
async function handlePasswordReset(event) {
  event.preventDefault();

  if (isAuthLoading) {
    return;
  }

  let isReset = false;
  setAuthLoading(true);
  accountStatus.textContent = "Resetting your password...";

  try {
    const data = await sendJsonRequest("/api/auth/reset-password", "POST", {
      username: resetUsername.value.trim(),
      recoveryCode: resetCode.value.trim(),
      newPassword: resetPassword.value
    });

    if (!data.user) {
      throw new Error("The reset finished without signing you in. Log in with your new password.");
    }

    authState = {
      authConfigured: true,
      user: data.user
    };
    resetForm.reset();
    accountForm.reset();
    setAccountMode("login");
    renderAccountState();
    accountProfileStatus.textContent = `Your password is changed and you're logged in. ${formatCodesRemaining(
      data.user.recoveryCodesRemaining
    )}`.trim();
    isReset = true;

    openRequestedWatchlist();
  } catch (error) {
    accountStatus.textContent = getErrorMessage(error);
  } finally {
    setAuthLoading(false);

    if (!accountModal.hidden) {
      (isReset ? accountLogoutButton : resetCode).focus();
    }
  }
}

// Describes how many recovery codes are left, or says nothing when the server didn't.
function formatCodesRemaining(count) {
  if (!Number.isInteger(count)) {
    return "";
  }

  if (!count) {
    return "You have no recovery codes left.";
  }

  return `You have ${count} unused recovery code${count === 1 ? "" : "s"}.`;
}

// Shows a new set of codes once; they live only in this dialog and are wiped when it closes.
function showNewRecoveryCodes(codes, introduction) {
  if (!Array.isArray(codes) || !codes.length) {
    return;
  }

  if (!accountModal.hidden) {
    closeAccountModal();
  }

  shownRecoveryCodes = codes.map(String);
  recoveryCodesReturnFocus = accountDataModal.hidden ? accountButton : accountDataClose;
  recoveryCodesIntro.textContent = `${introduction} If you forget your password, one of these codes lets you set a new one. Each works once. This is the only time we can show them, so save them somewhere safe.`;
  recoveryCodeList.replaceChildren(
    ...shownRecoveryCodes.map((code) => {
      const item = document.createElement("li");
      item.textContent = code;
      return item;
    })
  );
  recoverySaved.checked = false;
  recoveryCodesStatus.textContent = "";
  recoveryCodesModal.hidden = false;
  updateLibraryBodyLock();
  recoveryCodesTitle.focus();
}

// Reports whether this browser has confirmed age and agreed to the current policy.
function hasConsent() {
  return (
    hasSessionConsent || readStorage(CONSENT_STORAGE_KEY)?.version === CONSENT_VERSION
  );
}

// Asks for age and policy agreement, remembering what to do next.
function openConsent(action, returnFocusElement) {
  consentAction = action;
  consentReturnFocus = returnFocusElement;
  consentModal.hidden = false;
  updateLibraryBodyLock();
  consentTitle.focus();
}

// Closes the consent dialog and returns to the control that opened it.
function closeConsent() {
  consentModal.hidden = true;
  consentAction = null;
  updateLibraryBodyLock();
  consentReturnFocus?.focus();
}

// Saves the agreement for this browser, then carries on with the chat message or video.
function acceptConsent() {
  const action = consentAction;
  hasSessionConsent = true;
  writeStorage(CONSENT_STORAGE_KEY, { version: CONSENT_VERSION });
  closeConsent();
  action?.();
}

// Closes the codes dialog only once the person says the codes are saved.
function closeRecoveryCodes() {
  if (!recoverySaved.checked) {
    recoveryCodesStatus.textContent =
      "These codes won't be shown again. Save them, then check the box to finish.";
    recoverySaved.focus();
    return;
  }

  shownRecoveryCodes = [];
  recoveryCodeList.replaceChildren();
  recoverySaved.checked = false;
  recoveryCodesStatus.textContent = "";
  recoveryCodesModal.hidden = true;
  updateLibraryBodyLock();
  const isLauncherHidden = !recoveryCodesReturnFocus.getClientRects().length;
  (isLauncherHidden ? watchlistTitle : recoveryCodesReturnFocus).focus();
}

// Copies the codes, one per line.
async function copyRecoveryCodes() {
  try {
    await navigator.clipboard.writeText(shownRecoveryCodes.join("\n"));
    recoveryCodesStatus.textContent = "Codes copied. Paste them somewhere safe.";
  } catch (error) {
    recoveryCodesStatus.textContent =
      "Copying didn't work in this browser. Download the codes or write them down.";
  }
}

// Saves the codes as a small text file that says what they are for.
function downloadRecoveryCodes() {
  const text = [
    "Need a Rec? recovery codes",
    `Username: ${authState.user?.username || ""}`,
    "",
    "Each code resets your password once. Keep this file private.",
    "",
    ...shownRecoveryCodes,
    ""
  ].join("\r\n");
  saveFile(new Blob([text], { type: "text/plain" }), "need-a-rec-recovery-codes.txt");
  recoveryCodesStatus.textContent = "Downloading need-a-rec-recovery-codes.txt.";
}

// Hands a file to the browser's own download flow.
function saveFile(blob, fileName) {
  const fileUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = fileUrl;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(fileUrl), 10000);
}

// Logs the current user out and resets account UI state.
async function handleAccountLogout() {
  if (isAuthLoading) {
    return;
  }

  const isInDialog = !accountModal.hidden;
  setAuthLoading(true);
  accountProfileStatus.textContent = "Logging out...";

  try {
    await sendJsonRequest("/api/auth/logout", "POST");
    clearSignedInState();
    accountStatus.textContent = "Logged out.";

    if (!isInDialog) {
      showSiteNotice("Logged out.");
    }
  } catch (error) {
    accountProfileStatus.textContent = getErrorMessage(error);

    if (!isInDialog) {
      showSiteNotice(getErrorMessage(error));
    }
  } finally {
    setAuthLoading(false);
    const target = authState.user ? accountLogoutButton : accountUsername;
    (isInDialog ? target : accountButton).focus();
  }
}

// Forgets the signed-in user and anything on screen that came from the account.
function clearSignedInState() {
  authState = {
    authConfigured: true,
    user: null
  };
  window.clearTimeout(librarySaveTimer);
  clearSavedLibrary();
  isReauthConfirmed = false;
  writeTabStorage(CODES_PROMPT_KEY, "");
  sessionHiddenIds.clear();
  lastPickRecommendationsData = null;
  accountForm.reset();
  setAccountMode("login", { preserveStatus: true });
  renderAccountState();
  updatePickSearchButtonState();

  if (!watchlistPage.hidden) {
    closeWatchlist({ updateHistory: true });
  }
}

// Applies the shared auth-loading flag and refreshes disabled controls.
function setAuthLoading(isLoading) {
  isAuthLoading = isLoading;
  updateAccountControlsDisabled();
}

// Enables or disables account controls based on auth readiness and in-flight requests.
function updateAccountControlsDisabled() {
  const formDisabled = isAuthLoading || authState.authConfigured === false;

  [
    ...accountForm.elements,
    ...resetForm.elements,
    googleButton,
    forgotPasswordButton
  ].forEach((element) => {
    element.disabled = formDisabled;
  });

  [...accountModeButtons, accountButton, accountLogoutButton, accountMenuLogout].forEach(
    (button) => {
      button.disabled = isAuthLoading;
    }
  );

  const isRegister = accountMode === "register";

  resetSubmit.textContent = isAuthLoading ? "Resetting..." : "Reset password";

  if (isAuthLoading) {
    accountSubmit.textContent = isRegister ? "Creating..." : "Logging in...";
  } else {
    accountSubmit.textContent = isRegister ? "Create account" : "Login";
  }
}

// Opens the Account & data dialog after requiring a signed-in account.
async function openAccountData(returnFocusElement = accountButton, message = "") {
  const canOpen = await requireSignedIn({
    message: "Log in to manage your account and data.",
    returnFocusElement
  });

  if (!canOpen) {
    return;
  }

  accountDataReturnFocus = returnFocusElement || accountButton;
  accountDataModal.hidden = false;
  accountDataStatus.textContent = message;
  updateLibraryBodyLock();
  renderAccountData();
  accountDataClose.focus();
  loadPendingMerge();
}

// Shows the merge confirmation when the server is holding one for this session.
async function loadPendingMerge() {
  const user = authState.user;

  // Only a password account without Google can have a merge waiting.
  if (!user?.hasPassword || user.googleLinked) {
    mergePanel.hidden = true;
    return;
  }

  try {
    const { merge } = await sendJsonRequest("/api/account/merge", "GET");

    if (accountDataModal.hidden || authState.user?.id !== user.id) {
      return;
    }

    mergePanel.hidden = !merge;

    if (merge) {
      mergeWarning.textContent = describeMerge(merge);

      if (document.activeElement === accountDataClose) {
        mergeNo.focus();
        mergePanel.scrollIntoView({ block: "nearest" });
      }
    }
  } catch (error) {
    mergePanel.hidden = true;
    accountDataStatus.textContent = getErrorMessage(error);
  }
}

// Spells out what merging will do before anyone agrees to it.
function describeMerge(merge) {
  const count = (number, noun) => `${number} ${noun}${number === 1 ? "" : "s"}`;
  return [
    `Merge ${merge.displayName} (username ${merge.username}) into this account?`,
    `Its ${count(merge.savedMovies, "saved movie")} and ${count(merge.hiddenMovies, "hidden movie")} move here.`,
    "If both accounts saved the same movie, the newer entry wins.",
    `Your username ${authState.user.username} and your password stay the same, Google will sign you in here,`,
    `and the ${merge.username} account is removed. This cannot be undone.`
  ].join(" ");
}

// Merges the other account into this one, then refreshes what came from saved data.
async function handleMergeAccounts() {
  const isMerged = await runAccountDataAction("Merging accounts...", mergeYes, async () => {
    await sendJsonRequest("/api/account/merge", "POST");
    authState.user = { ...authState.user, googleLinked: true };
    mergePanel.hidden = true;
    lastPickRecommendationsData = null;
    renderAccountState();
    updatePickSearchButtonState();

    if (!watchlistPage.hidden) {
      loadWatchlist();
    }

    return "The accounts are merged. You can now sign in with Google or your username and password.";
  });

  if (!isMerged) {
    const problem = accountDataStatus.textContent;
    await loadPendingMerge();
    accountDataStatus.textContent = problem;
  }
}

// Declines the merge and leaves both accounts as they are.
async function handleCancelMerge() {
  await runAccountDataAction("Cancelling...", googleLinkButton, async () => {
    await sendJsonRequest("/api/account/merge", "DELETE");
    mergePanel.hidden = true;
    return "Nothing was merged. Both accounts are unchanged.";
  });
}

// Reopens the panel someone was using before Google asked them to confirm.
function openAccountDataStep(step) {
  const steps = {
    password: [passwordButton, passwordPanel, getPasswordFocusTarget],
    recovery: [recoveryButton, recoveryPanel, () => recoveryPassword],
    delete: [deleteAccountButton, deleteAccountForm, getDeleteFocusTarget]
  };

  if (accountDataModal.hidden || !Object.hasOwn(steps, step)) {
    return;
  }

  const [button, panel, getFocusTarget] = steps[step];

  if (panel.hidden && !button.hidden) {
    toggleDangerPanel(button, panel, getFocusTarget(), { keepStatus: true });
  }
}

// Reports whether this account has to confirm with Google before a sensitive change.
function needsReauth() {
  return !authState.user?.hasPassword && !isReauthConfirmed;
}

// Returns the first usable control in the password panel.
function getPasswordFocusTarget() {
  if (needsReauth()) {
    return passwordReauthButton;
  }

  return authState.user?.hasPassword ? currentPassword : newPassword;
}

// Returns the first usable control in the delete panel.
function getDeleteFocusTarget() {
  return needsReauth() ? deleteReauthButton : deleteUsername;
}

// Closes the Account & data dialog and resets every confirmation step.
function closeAccountData() {
  accountDataModal.hidden = true;
  accountDataStatus.textContent = "";
  mergePanel.hidden = true;
  closeDangerPanel(passwordButton, passwordPanel);
  closeDangerPanel(recoveryButton, recoveryPanel);
  closeDangerPanel(clearTasteButton, clearTasteConfirm);
  closeDangerPanel(deleteAccountButton, deleteAccountForm);
  updateLibraryBodyLock();
  accountDataReturnFocus?.focus();
}

// Describes the linked sign-in methods and offers only the actions that will work.
function renderAccountData() {
  const user = authState.user;

  if (!user) {
    return;
  }

  signinPasswordText.textContent = user.hasPassword
    ? `Username and password: on, as ${user.username}`
    : `Username and password: not set up. Your username is ${user.username}.`;
  passwordButton.textContent = user.hasPassword ? "Change password" : "Set a password";
  passwordUsername.value = user.username;
  recoveryUsername.value = user.username;
  currentPasswordField.hidden = !user.hasPassword;
  passwordReauth.hidden = !needsReauth();
  passwordFields.hidden = needsReauth();
  deleteReauth.hidden = !needsReauth();
  deleteFields.hidden = needsReauth();
  deleteAccountYes.hidden = needsReauth();
  recoveryButton.hidden = !user.hasPassword;
  recoveryText.textContent = user.hasPassword
    ? `${formatCodesRemaining(user.recoveryCodesRemaining)} A code lets you back in if you forget your password.`.trim()
    : "Recovery codes reset a forgotten password. Set a password first to get them.";
  signinGoogleRow.hidden = !siteConfig.googleEnabled && !user.googleLinked;

  if (!user.googleLinked) {
    signinGoogleText.textContent = "Google: not linked";
  } else {
    signinGoogleText.textContent = user.hasPassword
      ? "Google: linked"
      : "Google: linked. It's your only way to sign in, so it can't be unlinked.";
  }

  googleLinkButton.textContent = user.googleLinked ? "Unlink Google" : "Link Google";
  googleLinkButton.hidden = Boolean(user.googleLinked && !user.hasPassword);
  mergeHint.hidden = !(siteConfig.googleEnabled && user.googleLinked && !user.hasPassword);
  deleteUsernameLabel.textContent = `Type your username, ${user.username}, to confirm`;
  deletePasswordField.hidden = !user.hasPassword;
}

// Links Google through a redirect, or unlinks it in place.
async function handleGoogleLinkClick() {
  if (isAccountDataLoading) {
    return;
  }

  if (!authState.user?.googleLinked) {
    startGoogleAuth("link");
    return;
  }

  await runAccountDataAction("Unlinking Google...", googleLinkButton, async () => {
    await sendJsonRequest("/api/auth/google", "DELETE");
    authState.user = { ...authState.user, googleLinked: false };
    renderAccountData();
    return "Google is unlinked. Use your username and password to sign in.";
  });
}

// Runs one account action with shared progress, result, and focus handling.
async function runAccountDataAction(progressText, focusElement, action) {
  if (isAccountDataLoading) {
    return false;
  }

  accountDataStatus.textContent = progressText;
  setAccountDataLoading(true);

  try {
    accountDataStatus.textContent = await action();
    return true;
  } catch (error) {
    accountDataStatus.textContent = getErrorMessage(error);

    if (error.code === "reauth-required") {
      isReauthConfirmed = false;
      renderAccountData();
    }
    return false;
  } finally {
    setAccountDataLoading(false);

    if (!accountDataModal.hidden && recoveryCodesModal.hidden) {
      (focusElement.offsetParent ? focusElement : accountDataClose).focus();
    }
  }
}

// Disables the account data controls while one of their requests is running.
function setAccountDataLoading(isLoading) {
  isAccountDataLoading = isLoading;
  accountDataModal.querySelectorAll(".small-button").forEach((button) => {
    button.disabled = isLoading;
  });
}

// Shows a problem with one account field and moves focus to it.
function showAccountFieldError(field, message) {
  accountDataStatus.textContent = message;
  field.setAttribute("aria-invalid", "true");
  field.focus();
}

// Changes the password, or sets the first one for an account that only used Google.
async function handlePasswordSave(event) {
  event.preventDefault();

  if (needsReauth() || isAccountDataLoading) {
    return;
  }

  const hadPassword = authState.user.hasPassword;
  currentPassword.removeAttribute("aria-invalid");
  newPassword.removeAttribute("aria-invalid");

  if (hadPassword && !currentPassword.value) {
    showAccountFieldError(currentPassword, "Enter your current password.");
    return;
  }

  if (newPassword.value.length < MIN_PASSWORD_LENGTH) {
    showAccountFieldError(
      newPassword,
      `Use a new password with at least ${MIN_PASSWORD_LENGTH} characters.`
    );
    return;
  }

  const body = { newPassword: newPassword.value };

  if (hadPassword) {
    body.currentPassword = currentPassword.value;
  }

  let recoveryCodes;
  const isSaved = await runAccountDataAction(
    "Saving your password...",
    hadPassword ? currentPassword : newPassword,
    async () => {
      const data = await sendJsonRequest("/api/account/password", "POST", body);
      authState.user = { ...authState.user, hasPassword: true, ...data.user };
      recoveryCodes = data.recoveryCodes;

      if (recoveryCodes) {
        authState.user.recoveryCodesRemaining = recoveryCodes.length;
      }
      return hadPassword ? "Your password is changed." : "Your password is set.";
    }
  );

  if (isSaved) {
    closeDangerPanel(passwordButton, passwordPanel, true);
    renderAccountState();
    showNewRecoveryCodes(recoveryCodes, "Your password is set.");
  } else if (needsReauth()) {
    passwordReauthButton.focus();
  }
}

// Replaces the recovery codes after checking the current password.
async function handleNewRecoveryCodes(event) {
  event.preventDefault();

  if (isAccountDataLoading) {
    return;
  }

  recoveryPassword.removeAttribute("aria-invalid");

  if (!recoveryPassword.value) {
    showAccountFieldError(recoveryPassword, "Enter your current password.");
    return;
  }

  let recoveryCodes;
  const isMade = await runAccountDataAction(
    "Making new codes...",
    recoveryPassword,
    async () => {
      const data = await sendJsonRequest("/api/account/recovery-codes", "POST", {
        currentPassword: recoveryPassword.value
      });
      recoveryCodes = data.recoveryCodes;
      authState.user = {
        ...authState.user,
        recoveryCodesRemaining: recoveryCodes.length
      };
      return "Your new codes are ready. The old ones no longer work.";
    }
  );

  if (isMade) {
    closeDangerPanel(recoveryButton, recoveryPanel, true);
    renderAccountState();
    showNewRecoveryCodes(recoveryCodes, "Your old codes no longer work.");
  }
}

// Downloads the account export as a JSON file.
function handleAccountExport() {
  runAccountDataAction("Preparing your download...", accountExportButton, async () => {
    const response = await fetch("/api/account/export");

    if (!response.ok) {
      const data = await readJsonResponse(response);
      throw createRequestError(
        response,
        data,
        "Your data couldn't be downloaded. Please try again."
      );
    }

    saveFile(await response.blob(), "need-a-rec-data.json");
    return "Your data is downloading as need-a-rec-data.json.";
  });
}

// Opens or closes a confirmation panel for an action that cannot be undone.
function toggleDangerPanel(button, panel, focusElement, options = {}) {
  if (!panel.hidden) {
    closeDangerPanel(button, panel, true);
    return;
  }

  if (!options.keepStatus) {
    accountDataStatus.textContent = "";
  }

  panel.hidden = false;
  button.setAttribute("aria-expanded", "true");
  focusElement.focus();
  panel.scrollIntoView({ block: "nearest" });
}

// Closes a confirmation panel and forgets anything typed into it.
function closeDangerPanel(button, panel, shouldFocus = false) {
  panel.hidden = true;
  button.setAttribute("aria-expanded", "false");
  panel.querySelectorAll("input:not([readonly])").forEach((field) => {
    field.removeAttribute("aria-invalid");
    field.value = "";
    field.removeAttribute("aria-invalid");
  });

  if (shouldFocus) {
    button.focus();
  }
}

// Clears saved taste data after the confirmation step.
async function handleClearTasteData() {
  const isCleared = await runAccountDataAction(
    "Clearing your taste data...",
    clearTasteYes,
    async () => {
      await sendJsonRequest("/api/account/taste-data", "DELETE");
      sessionHiddenIds.clear();
      scheduleLibrarySave();
      return "Your taste data is cleared.";
    }
  );

  if (isCleared) {
    closeDangerPanel(clearTasteButton, clearTasteConfirm, true);
  }
}

// Deletes the account once the username, and password when there is one, are entered.
async function handleDeleteAccount(event) {
  event.preventDefault();

  const user = authState.user;

  if (!user || isAccountDataLoading || needsReauth()) {
    return;
  }

  const confirmUsername = deleteUsername.value.trim();
  const isNameWrong = confirmUsername.toLowerCase() !== user.username.toLowerCase();
  const isPasswordMissing = user.hasPassword && !deletePassword.value;
  deleteUsername.setAttribute("aria-invalid", String(isNameWrong));
  deletePassword.setAttribute("aria-invalid", String(!isNameWrong && isPasswordMissing));

  if (isNameWrong) {
    accountDataStatus.textContent = `Type ${user.username} exactly to confirm.`;
    deleteUsername.focus();
    return;
  }

  if (isPasswordMissing) {
    accountDataStatus.textContent = "Enter your password to confirm.";
    deletePassword.focus();
    return;
  }

  const body = { confirmUsername };

  if (user.hasPassword) {
    body.password = deletePassword.value;
  }

  const isDeleted = await runAccountDataAction(
    "Deleting your account...",
    user.hasPassword ? deletePassword : deleteUsername,
    async () => {
      await sendJsonRequest("/api/account", "DELETE", body);
      return "";
    }
  );

  if (!isDeleted) {
    if (needsReauth()) {
      deleteReauthButton.focus();
    }
    return;
  }

  writeStoredHidden([]);
  clearFilters();
  accountDataReturnFocus = accountButton;
  clearSignedInState();
  closeAccountData();
  showSiteNotice("Your account and everything in it have been deleted.");
}

// Safely reads a JSON response body and returns an empty object when parsing fails.
async function readJsonResponse(response) {
  try {
    return await response.json();
  } catch (error) {
    return {};
  }
}

// Chooses the best display name available for a signed-in user.
function getAccountDisplayName(user) {
  return String(user?.displayName || user?.username || "Movie fan").trim();
}

// Shortens long account names so the header button stays compact.
function shortenAccountName(name) {
  const normalizedName = String(name || "Movie fan").trim();

  if (normalizedName.length <= 18) {
    return normalizedName;
  }

  return `${normalizedName.slice(0, 15)}...`;
}

// Clears and hides the movie search result listbox.
function closeResults() {
  movieResultsEl.hidden = true;
  movieResultsEl.replaceChildren();
  movieSearchInput.setAttribute("aria-expanded", "false");
  movieSearchInput.removeAttribute("aria-activedescendant");
  searchResults = [];
  highlightedResult = -1;
}

// Updates the status text inside the movie-picker modal.
function setMovieStatus(text) {
  movieSearchStatus.textContent = text;
}

// Returns the currently selected poster picks in the compact API payload shape.
function getFavoriteMoviePayload() {
  return selectedMovies.filter(Boolean).map((movie) => ({
    id: movie.id,
    title: movie.title,
    year: movie.year
  }));
}

// Builds a cache key from the selected picks and the filters that shaped their results.
function getPickResultKey() {
  const picks = getFavoriteMoviePayload()
    .map((movie) => String(movie.id || `${movie.title}:${movie.year || ""}`))
    .sort()
    .join("|");
  return picks ? `${picks}#${JSON.stringify(activeFilters)}` : "";
}

// Checks whether cached pick recommendations still belong to the current picks and filters.
function hasCurrentPickRecommendations() {
  const pickKey = getPickResultKey();
  return Boolean(
    pickKey &&
      lastPickRecommendationKey === pickKey &&
      getVisibleRelatedMovies(lastPickRecommendationsData).length
  );
}

// Formats movie display labels consistently across cards, modals, and status text.
function formatMovieTitle(movie) {
  return movie.year ? `${movie.title} (${movie.year})` : movie.title;
}

// Appends one chat message bubble, scrolls to it, and returns the element.
function addMessage(role, text) {
  const isUser = role === "user";
  const message = document.createElement("article");
  message.className = `message message-${isUser ? "user" : "bot"}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.setAttribute("aria-hidden", "true");
  avatar.textContent = isUser ? "Y" : "M";

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  const speaker = document.createElement("span");
  speaker.className = "sr-only";
  speaker.textContent = isUser ? "You said: " : "Reply: ";
  bubble.append(speaker, text);

  message.append(avatar, bubble);
  messagesEl.append(message);
  messagesEl.scrollTop = messagesEl.scrollHeight;
  return message;
}

// Drops Markdown asterisks around words, leaving bullets and titles like M*A*S*H alone.
function stripEmphasisMarks(text) {
  return String(text)
    .replace(/(^|[\s("'])\*+(?=\S)/g, "$1")
    .replace(/(\S)\*+(?=$|[\s.,;:!?)"'])/g, "$1");
}

// Applies chat-loading UI state and updates the status pill; typing stays available.
function setLoading(isLoading) {
  isChatLoading = isLoading;
  form.querySelector("button").disabled = isLoading;
  statusPill.textContent = isLoading ? "Thinking" : "Ready";
}

// Applies recommendation-loading UI state while keeping search text untouched.
function setRelatedLoading(isLoading) {
  isRelatedLoading = isLoading;
  relatedResultsGrid.setAttribute("aria-busy", String(isLoading));
  updatePickSearchButtonState();
}

// Enables pick search and cached-result actions according to current loading and cache state.
function updatePickSearchButtonState() {
  const canShowLastPickRecommendations = hasCurrentPickRecommendations();

  pickSearchButton.disabled = isRelatedLoading;
  surpriseButton.disabled = isRelatedLoading;
  pickResultsButton.hidden = !canShowLastPickRecommendations;
  pickResultsButton.disabled = isRelatedLoading || !canShowLastPickRecommendations;
}
