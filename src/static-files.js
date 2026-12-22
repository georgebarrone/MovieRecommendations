// Serves the browser app: files from public/, compression, revalidation, and the build stamp for offline use.
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { promisify } = require("util");
const zlib = require("zlib");
const { sendText, setServiceWorkerPolicy } = require("./http");

const BUILD_PLACEHOLDER = /__BUILD__/g;
const COMPRESSIBLE = new Set([".html", ".css", ".js", ".json", ".webmanifest", ".svg", ".ttf", ".ico"]);
const MAX_CACHED_BODIES = 200;

// Clean page addresses map to the HTML files behind them.
const PAGE_FILES = new Map([
  ["/", "/index.html"],
  ["/privacy", "/privacy.html"],
  ["/accessibility", "/accessibility.html"]
]);

// Static MIME types make the tiny file server return useful content headers.
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

const compressors = {
  br: (body) =>
    promisify(zlib.brotliCompress)(body, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 }
    }),
  gzip: promisify(zlib.gzip)
};

// Builds the file handler. The build stamp changes whenever any public file does.
function createStaticFiles(publicDir) {
  const build = createBuildStamp(publicDir);
  const compressedBodies = new Map();

  // Compresses each distinct body once, forgetting everything if the store ever grows large.
  function compress(body, etag, encoding) {
    const key = `${etag}:${encoding}`;

    if (!compressedBodies.has(key)) {
      if (compressedBodies.size >= MAX_CACHED_BODIES) {
        compressedBodies.clear();
      }

      compressedBodies.set(key, compressors[encoding](body));
    }

    return compressedBodies.get(key);
  }

  // Serves files from inside the public directory only, including the clean page addresses.
  return async function serveStatic(pathname, res) {
    let decodedPath;

    try {
      decodedPath = decodeURIComponent(PAGE_FILES.get(pathname) || pathname);
    } catch (error) {
      sendText(res, 400, "Bad request");
      return;
    }

    const filePath = path.join(publicDir, decodedPath);

    if (decodedPath.includes("\0") || !filePath.startsWith(publicDir + path.sep)) {
      sendText(res, 403, "Forbidden");
      return;
    }

    let body;

    try {
      body = await fs.promises.readFile(filePath);
    } catch (error) {
      sendText(res, 404, "Not found");
      return;
    }

    const ext = path.extname(filePath);

    if (ext === ".html" || decodedPath === "/sw.js") {
      body = Buffer.from(body.toString("utf8").replace(BUILD_PLACEHOLDER, build));
    }

    if (decodedPath === "/sw.js") {
      setServiceWorkerPolicy(res);
    }

    const headers = { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" };
    const etag = `W/"${createHash(body)}"`;

    // The PIN page has already asked never to be stored. Everything else is kept but checked each time.
    if (!res.hasHeader("Cache-Control")) {
      headers["Cache-Control"] = "private, no-cache";
      headers.ETag = etag;

      if (String(res.req?.headers["if-none-match"] || "").split(/\s*,\s*/).includes(etag)) {
        res.writeHead(304, headers);
        res.end();
        return;
      }
    }

    if (COMPRESSIBLE.has(ext)) {
      headers.Vary = "Accept-Encoding";
      const encoding = chooseEncoding(res.req?.headers["accept-encoding"]);

      if (encoding) {
        body = await compress(body, etag, encoding);
        headers["Content-Encoding"] = encoding;
      }
    }

    headers["Content-Length"] = body.length;
    res.writeHead(200, headers);
    res.end(body);
  };
}

// Picks Brotli over gzip among the encodings the browser accepts.
function chooseEncoding(header) {
  const accepted = String(header || "")
    .toLowerCase()
    .split(",")
    .map((part) => part.trim().split(/\s*;\s*q=/))
    .filter(([, quality]) => quality === undefined || Number(quality) > 0)
    .map(([name]) => name);
  return ["br", "gzip"].find((name) => accepted.includes(name)) || "";
}

// Hashes every public file's name and content into one short stamp.
function createBuildStamp(directory) {
  const hash = crypto.createHash("sha256");

  const addFolder = (folder) => {
    fs.readdirSync(folder, { withFileTypes: true })
      .sort((first, second) => (first.name < second.name ? -1 : 1))
      .forEach((entry) => {
        const entryPath = path.join(folder, entry.name);

        if (entry.isDirectory()) {
          addFolder(entryPath);
        } else {
          hash.update(path.relative(directory, entryPath)).update(fs.readFileSync(entryPath));
        }
      });
  };

  addFolder(directory);
  return hash.digest("hex").slice(0, 12);
}

function createHash(body) {
  return crypto.createHash("sha256").update(body).digest("base64url").slice(0, 22);
}

module.exports = { createStaticFiles };
