// The animated poster wall, shared by the site and the PIN page.
const posterWall = document.querySelector("#poster-wall");
const POSTER_WALL_TARGET_COLUMN_WIDTH = 74;
const POSTER_WALL_MIN_COLUMNS = 7;
const POSTER_WALL_MAX_COLUMNS = 48;
const POSTER_WALL_MIN_ROWS = 10;
const POSTER_WALL_MAX_ROWS = 22;
const POSTER_WALL_EXTRA_ROWS = 3;
const POSTER_WALL_BASE_SPEED = 8.5;
const POSTER_WALL_SPEED_VARIANCE = 4;
const POSTER_WALL_MAX_FRAME_DELTA = 0.05;

// Local fallback posters keep the animated wall working even before the API responds.
const fallbackWallPosters = [
  {
    title: "The Matrix",
    posterUrl: "https://image.tmdb.org/t/p/w342/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg"
  },
  {
    title: "Inception",
    posterUrl: "https://image.tmdb.org/t/p/w342/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg"
  },
  {
    title: "Interstellar",
    posterUrl: "https://image.tmdb.org/t/p/w342/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg"
  },
  {
    title: "Arrival",
    posterUrl: "https://image.tmdb.org/t/p/w342/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg"
  },
  {
    title: "Parasite",
    posterUrl: "https://image.tmdb.org/t/p/w342/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg"
  },
  {
    title: "Knives Out",
    posterUrl: "https://image.tmdb.org/t/p/w342/pThyQovXQrw2m0s9x82twj48Jq4.jpg"
  },
  {
    title: "La La Land",
    posterUrl: "https://image.tmdb.org/t/p/w342/uDO8zWDhfWwoFdKS4fzkUJt0Rf0.jpg"
  },
  {
    title: "The Grand Budapest Hotel",
    posterUrl: "https://image.tmdb.org/t/p/w342/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg"
  },
  {
    title: "Blade Runner 2049",
    posterUrl: "https://image.tmdb.org/t/p/w342/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg"
  },
  {
    title: "Whiplash",
    posterUrl: "https://image.tmdb.org/t/p/w342/7fn624j5lj3xTme2SgiLCeuedmO.jpg"
  }
];

let currentPosterWallPosters = [];
let posterWallResizeFrame = 0;
let posterWallLayoutKey = "";
let posterWallRows = 0;
let posterWallColumns = [];
let posterWallAnimationFrame = 0;
let posterWallLastTimestamp = 0;
let isPosterWallPaused = false;
let isPosterWallCovered = false;

// Phones reload a page that uses too much memory, so they get smaller artwork and a still wall behind windows.
const isSmallDevice = window.matchMedia("(max-width: 700px), (pointer: coarse)").matches;
const phoneWindows = window.matchMedia("(max-width: 700px), (max-height: 500px)");

// Loads poster-wall art from the API and falls back to local posters if the request fails.
async function loadPosterWall() {
  if (!posterWall) {
    return;
  }

  try {
    const response = await fetch("/api/movies/poster-wall");
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Could not load poster wall.");
    }

    renderPosterWall(data.posters || fallbackWallPosters);
  } catch (error) {
    renderPosterWall(fallbackWallPosters);
  }
}

// Builds the animated poster-wall columns from the available poster deck.
function renderPosterWall(posters) {
  const usablePosters = getUniquePosterWallPosters(posters);

  if (!usablePosters.length) {
    return;
  }

  currentPosterWallPosters = usablePosters;

  const { columnCount, rowsPerColumn, posterStride } = getPosterWallLayout();
  const layoutKey = `${columnCount}:${Math.round(posterStride)}`;

  // Phone address bars change the height while scrolling, so spare rows never force a reshuffle.
  if (
    layoutKey === posterWallLayoutKey &&
    rowsPerColumn <= posterWallRows &&
    posterWall.children.length
  ) {
    return;
  }

  posterWallLayoutKey = layoutKey;
  posterWallRows = rowsPerColumn;
  posterWall.style.setProperty("--poster-wall-columns", columnCount);
  stopPosterWallAnimation();
  posterWall.replaceChildren();

  const wallDeck = shuffleItems(usablePosters);
  const tileCount = rowsPerColumn + POSTER_WALL_EXTRA_ROWS;

  for (let columnIndex = 0; columnIndex < columnCount; columnIndex += 1) {
    const column = document.createElement("div");
    column.className = "poster-wall-column";

    const track = document.createElement("div");
    track.className = "poster-wall-track";
    track.dataset.direction = columnIndex % 2 === 0 ? "up" : "down";

    const state = {
      track,
      deck: createColumnPosterDeck(wallDeck, columnIndex),
      cursor: 0,
      direction: columnIndex % 2 === 0 ? -1 : 1,
      offset: -Math.random() * posterStride,
      stride: posterStride,
      speed:
        POSTER_WALL_BASE_SPEED +
        (columnIndex % 5) * 0.65 +
        Math.random() * POSTER_WALL_SPEED_VARIANCE,
      recentPosterKeys: [],
      recentPosterLimit: Math.min(
        usablePosters.length,
        Math.max(tileCount + 4, 18)
      ),
      tileSerial: columnIndex * 1000
    };

    for (let tileIndex = 0; tileIndex < tileCount; tileIndex += 1) {
      track.append(
        createPosterWallTile(
          getNextPosterForColumn(state),
          state.tileSerial
        )
      );
      state.tileSerial += 1;
    }

    track.style.setProperty("--wall-offset", `${state.offset.toFixed(2)}px`);

    column.append(track);
    posterWall.append(column);
    posterWallColumns.push(state);
  }

  startPosterWallAnimation();
}

// Schedules a single poster-wall rerender for viewport changes.
function schedulePosterWallRender() {
  if (!currentPosterWallPosters.length || posterWallResizeFrame) {
    return;
  }

  posterWallResizeFrame = window.requestAnimationFrame(() => {
    posterWallResizeFrame = 0;
    renderPosterWall(currentPosterWallPosters);
  });
}

// Calculates poster-wall column and row counts from the current viewport size.
function getPosterWallLayout() {
  const wallWidth = Math.max(posterWall.offsetWidth || 0, window.innerWidth || 0);
  const wallHeight = Math.max(posterWall.offsetHeight || 0, window.innerHeight || 0);
  const columnCount = clampNumber(
    Math.ceil(wallWidth / POSTER_WALL_TARGET_COLUMN_WIDTH),
    POSTER_WALL_MIN_COLUMNS,
    POSTER_WALL_MAX_COLUMNS
  );
  const gap = Number.parseFloat(window.getComputedStyle(posterWall).columnGap) || 8;
  const columnWidth = Math.max(
    38,
    (wallWidth - gap * (columnCount - 1)) / columnCount
  );
  const posterStride = columnWidth * 1.5 + gap;
  const rowsPerColumn = clampNumber(
    Math.ceil((wallHeight + posterStride) / posterStride),
    POSTER_WALL_MIN_ROWS,
    POSTER_WALL_MAX_ROWS
  );

  return { columnCount, rowsPerColumn, posterStride };
}

// Clamps a numeric layout value into a safe minimum and maximum range.
function clampNumber(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

// Starts the poster-wall animation loop if it is not already running.
function startPosterWallAnimation() {
  if (isPosterWallPaused || isPosterWallCovered || posterWallAnimationFrame || !posterWallColumns.length) {
    return;
  }

  posterWallLastTimestamp = performance.now();
  posterWallAnimationFrame = window.requestAnimationFrame(stepPosterWall);
}

// Freezes or resumes the wall in place without rebuilding its columns or changing its look.
function setPosterWallPaused(isPaused) {
  isPosterWallPaused = Boolean(isPaused);
  updatePosterWallMotion();
}

// Rests the wall while a phone window hides it. Bigger screens still show it around the window.
function setPosterWallCovered(isCovered) {
  isPosterWallCovered = Boolean(isCovered) && phoneWindows.matches;
  updatePosterWallMotion();
}

// Runs or stops the animation to match both the visitor's choice and any open window.
function updatePosterWallMotion() {
  if (!isPosterWallPaused && !isPosterWallCovered) {
    startPosterWallAnimation();
    return;
  }

  if (posterWallAnimationFrame) {
    window.cancelAnimationFrame(posterWallAnimationFrame);
    posterWallAnimationFrame = 0;
  }
}

// Stops the poster-wall animation loop and clears its frame bookkeeping.
function stopPosterWallAnimation() {
  if (posterWallAnimationFrame) {
    window.cancelAnimationFrame(posterWallAnimationFrame);
  }

  posterWallAnimationFrame = 0;
  posterWallLastTimestamp = 0;
  posterWallColumns = [];
}

// Advances every poster-wall column and recycles tiles when they leave the visible loop.
function stepPosterWall(timestamp) {
  const elapsedSeconds = Math.min(
    (timestamp - posterWallLastTimestamp) / 1000,
    POSTER_WALL_MAX_FRAME_DELTA
  );

  posterWallLastTimestamp = timestamp;

  posterWallColumns.forEach((state) => {
    if (!state.stride) {
      return;
    }

    state.offset += state.direction * state.speed * elapsedSeconds;

    if (state.direction < 0) {
      while (state.offset <= -state.stride) {
        recyclePosterWallTile(state);
        state.offset += state.stride;
      }
    } else {
      while (state.offset >= 0) {
        recyclePosterWallTile(state);
        state.offset -= state.stride;
      }
    }

    state.track.style.setProperty("--wall-offset", `${state.offset.toFixed(2)}px`);
  });

  posterWallAnimationFrame = window.requestAnimationFrame(stepPosterWall);
}

// Moves one poster-wall tile to the loop edge and swaps in the next poster for that column.
function recyclePosterWallTile(state) {
  const tile =
    state.direction < 0
      ? state.track.firstElementChild
      : state.track.lastElementChild;

  if (!tile) {
    return;
  }

  updatePosterWallTile(tile, getNextPosterForColumn(state), state.tileSerial);
  state.tileSerial += 1;

  if (state.direction < 0) {
    state.track.append(tile);
  } else {
    state.track.prepend(tile);
  }
}

// Creates a deterministic per-column poster deck so neighboring columns vary without obvious repeats.
function createColumnPosterDeck(posters, columnIndex) {
  if (posters.length < 2) {
    return [...posters];
  }

  const step = getCoprimeStep(posters.length, 5 + columnIndex * 6);
  const offset = (columnIndex * 17) % posters.length;

  return posters.map((_, index) => posters[(offset + index * step) % posters.length]);
}

// Finds a step size that walks the whole poster deck before repeating.
function getCoprimeStep(length, seed) {
  let step = seed % length || 1;

  while (getGreatestCommonDivisor(step, length) !== 1) {
    step = (step % length) + 1;
  }

  return step;
}

// Computes the greatest common divisor for poster deck stepping.
function getGreatestCommonDivisor(firstValue, secondValue) {
  let first = firstValue;
  let second = secondValue;

  while (second) {
    const next = first % second;
    first = second;
    second = next;
  }

  return first;
}

// Returns the next poster for a wall column while avoiding recent repeats in that column.
function getNextPosterForColumn(state) {
  if (!state.deck.length) {
    return null;
  }

  let selectedPoster = state.deck[state.cursor % state.deck.length];

  for (let attempts = 0; attempts < state.deck.length; attempts += 1) {
    const poster = state.deck[state.cursor % state.deck.length];
    state.cursor += 1;

    if (!state.recentPosterKeys.includes(getPosterKey(poster))) {
      selectedPoster = poster;
      break;
    }
  }

  rememberPosterForColumn(state, selectedPoster);
  return selectedPoster;
}

// Tracks recent posters in one column so the wall does not visibly loop the same art.
function rememberPosterForColumn(state, poster) {
  const key = getPosterKey(poster);

  if (!key) {
    return;
  }

  state.recentPosterKeys.push(key);

  while (state.recentPosterKeys.length > state.recentPosterLimit) {
    state.recentPosterKeys.shift();
  }
}

// Deduplicates poster-wall candidates by id, title, or poster URL before shuffling them.
function getUniquePosterWallPosters(posters) {
  const seenPosters = new Set();
  const uniquePosters = [];

  (Array.isArray(posters) ? posters : []).forEach((poster) => {
    if (!poster?.posterUrl) {
      return;
    }

    const key = getPosterKey(poster);

    if (seenPosters.has(key)) {
      return;
    }

    seenPosters.add(key);
    uniquePosters.push(poster);
  });

  return uniquePosters;
}

// Creates a stable identity key for poster-wall deduplication.
function getPosterKey(poster) {
  if (!poster) {
    return "";
  }

  return String(poster.id || poster.posterUrl || poster.title || "");
}

// Shuffles an array copy with Fisher-Yates so the original list is not mutated.
function shuffleItems(items) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

// Creates one poster-wall tile element with image loading configured for background art.
function createPosterWallTile(poster, index) {
  const tile = document.createElement("div");
  tile.className = "poster-wall-tile";

  const image = document.createElement("img");
  image.alt = "";
  image.decoding = "async";
  image.loading = "eager";
  image.fetchPriority = "low";
  image.addEventListener("load", () => {
    image.hidden = false;
  });
  image.addEventListener("error", () => {
    image.hidden = true;
  });

  tile.append(image);
  updatePosterWallTile(tile, poster, index);
  return tile;
}

// Updates an existing poster-wall tile with a new poster and tilt.
function updatePosterWallTile(tile, poster, index) {
  tile.style.setProperty("--tilt", `${((index % 5) - 2) * 0.55}deg`);
  tile.dataset.posterKey = getPosterKey(poster);

  const image = tile.querySelector("img");

  if (!image || !poster?.posterUrl) {
    return;
  }

  const posterUrl = isSmallDevice
    ? poster.posterUrl.replace("/t/p/w342/", "/t/p/w154/")
    : poster.posterUrl;

  if (image.src !== posterUrl) {
    image.src = posterUrl;
  }
}

loadPosterWall();

// Poster wall resize listeners keep the animated background fitted to viewport changes.
if (posterWall) {
  window.addEventListener("resize", schedulePosterWallRender);

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", schedulePosterWallRender);
  }
}
