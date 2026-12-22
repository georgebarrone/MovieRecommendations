const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const http = require("node:http");
const { after, before, test } = require("node:test");
const { startApp } = require("./support/app");

const PUBLIC_DIR = path.join(__dirname, "..", "public");
const PIN = "482913";
let app;

before(async () => {
  app = await startApp({ env: { SITE_PIN: PIN } });
});

after(() => app.stop());

// Opens a browser that has already entered the PIN.
async function createUnlockedBrowser() {
  const browser = app.createBrowser();
  assert.equal((await browser.post("/api/unlock", { pin: PIN })).status, 200);
  return browser;
}

// Reads a response without the automatic decompression that fetch does.
function getRaw(browser, pathname, headers) {
  const Cookie = [...browser.cookies].map((pair) => pair.join("=")).join("; ");

  return new Promise((resolve, reject) => {
    http
      .get(app.baseUrl + pathname, { headers: { Cookie, ...headers } }, (response) => {
        const chunks = [];
        response.on("data", (chunk) => chunks.push(chunk));
        response.on("end", () => resolve({ response, body: Buffer.concat(chunks) }));
      })
      .on("error", reject);
  });
}

test("files are compressed the way the browser asks", async () => {
  const browser = await createUnlockedBrowser();
  const original = fs.readFileSync(path.join(PUBLIC_DIR, "app.js"));
  const brotli = await getRaw(browser, "/app.js", { "Accept-Encoding": "gzip, br" });
  const gzip = await getRaw(browser, "/app.js", { "Accept-Encoding": "gzip, br;q=0" });
  const plain = await getRaw(browser, "/app.js", {});

  assert.equal(brotli.response.headers["content-encoding"], "br");
  assert.ok(brotli.body.length < original.length / 3);
  assert.deepEqual(zlib.brotliDecompressSync(brotli.body), original);
  assert.equal(gzip.response.headers["content-encoding"], "gzip");
  assert.deepEqual(zlib.gunzipSync(gzip.body), original);
  assert.equal(plain.response.headers["content-encoding"], undefined);
  assert.deepEqual(plain.body, original);
});

test("unchanged files answer 304, but never to a locked browser", async () => {
  const browser = await createUnlockedBrowser();
  const first = await browser.get("/app.js");
  const etag = first.headers.get("etag");
  assert.equal(first.headers.get("cache-control"), "private, no-cache");
  assert.equal((await browser.request("GET", "/app.js", undefined, { "If-None-Match": etag })).status, 304);

  const locked = await app.createBrowser().request("GET", "/app.js", undefined, { "If-None-Match": etag });
  assert.equal(locked.status, 404);
});

test("pages and the service worker share one build stamp", async () => {
  const browser = await createUnlockedBrowser();
  const worker = await browser.get("/sw.js");
  const [, build] = worker.text.match(/const BUILD = "([0-9a-f]{12})"/);
  assert.match(worker.headers.get("content-security-policy"), /connect-src 'self' https:\/\/image\.tmdb\.org/);

  for (const pathname of ["/", "/privacy", "/accessibility"]) {
    const page = await browser.get(pathname);
    assert.doesNotMatch(page.text, /__BUILD__/);
    assert.ok(page.text.includes(`/site.js?v=${build}`));
    assert.doesNotMatch(page.headers.get("content-security-policy"), /connect-src 'self' https/);

    // A file missing from the worker's list would be missing offline.
    for (const [, file] of page.text.matchAll(/(?:href|src)="(\/[^"?]+)\?v=/g)) {
      assert.ok(worker.text.includes(`"${file}"`), `${file} is saved for offline use`);
    }
  }
});

test("everything the service worker and manifest name exists", async () => {
  const browser = await createUnlockedBrowser();
  const worker = await browser.get("/sw.js");
  const listed = [...worker.text.matchAll(/"(\/[^"_]+\.\w+)"/g)].map(([, file]) => file);
  const manifest = await browser.get("/manifest.webmanifest");
  assert.match(manifest.headers.get("content-type"), /manifest\+json/);
  const icons = JSON.parse(manifest.text).icons.map((icon) => icon.src);
  assert.ok(listed.length > 10);

  for (const file of [...listed, ...icons]) {
    assert.equal((await browser.get(file)).status, 200, file);
  }
});

test("a locked browser is told to erase its copy and learns nothing new", async () => {
  const browser = app.createBrowser();
  assert.equal((await browser.get("/")).headers.get("x-site-locked"), "1");
  assert.equal((await (await createUnlockedBrowser()).get("/")).headers.get("x-site-locked"), null);

  for (const pathname of ["/sw.js", "/pwa.js", "/manifest.webmanifest"]) {
    assert.equal((await browser.get(pathname)).status, 404, pathname);
  }
});
