import assert from "node:assert/strict";
import "./example-config.mjs";
import { readFile, readdir } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = fileURLToPath(new URL("../", import.meta.url));
const builds = [
  {
    name: "debug",
    example: "examples/quickstart-dev.html",
    worker: "/node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs",
  },
  {
    name: "production",
    example: "examples/quickstart-prod.html",
    worker: "/dist/maplibre-gl-worker.mjs",
  },
];
const smokePages = new Map();

await Promise.all(
  builds.map(async (build) => {
    const html = await readFile(resolve(root, build.example), "utf8");
    const match = html.match(
      /<script\b[^>]*\btype\s*=\s*["']importmap["'][^>]*>([\s\S]*?)<\/script>/i,
    );
    assert.ok(match, `${build.example}: missing import map`);
    const importMap = JSON.parse(match[1]);
    assert.ok(importMap.imports.leaflet);
    assert.ok(importMap.imports["esri-leaflet-vector"]);
    smokePages.set(
      `/smoke-${build.name}.html`,
      `<!doctype html>
<html><head>
<link rel="stylesheet" href="/node_modules/leaflet/dist/leaflet.css">
<script type="importmap">${JSON.stringify(importMap)}</script>
<script>
globalThis.addEventListener("error", (event) => {
  globalThis.smokeError = String(event.error?.stack || event.message);
});
</script>
</head><body>
<div id="map" style="width:640px;height:480px"></div>
<script type="module">
import * as Leaflet from "leaflet";
import * as Vector from "esri-leaflet-vector";
try {
  globalThis.smokeVector = Vector;
  const map = Leaflet.map("map", { zoomAnimation: false }).setView([0, 0], 3);
  const layer = Vector.maplibreGLJSLayer({
    style: {
      version: 8,
      sources: {
        point: {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "Point", coordinates: [0, 0] }
          }
        }
      },
      layers: [{
        id: "point",
        type: "circle",
        source: "point",
        paint: { "circle-radius": 12, "circle-color": "#e53935" }
      }]
    }
  }).addTo(map);
  const gl = layer.getMaplibreMap();
  gl.on("error", (event) => {
    globalThis.smokeError = String(event.error?.message || event.error);
  });
  gl.once("idle", () => {
    try {
      globalThis.smokeFeatureCount = gl.queryRenderedFeatures({ layers: ["point"] }).length;
      if (!globalThis.smokeFeatureCount) throw new Error("GeoJSON point did not render");
      if (!gl.getCanvas().width || !gl.getCanvas().height) throw new Error("Empty canvas");
      globalThis.smokeReady = true;
    } catch (error) {
      globalThis.smokeError = String(error.stack || error);
    }
  });
} catch (error) {
  globalThis.smokeError = String(error.stack || error);
}
</script></body></html>`,
    );
  }),
);

const contentTypes = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(
      new URL(request.url, "http://localhost").pathname,
    );
    const filename = resolve(root, `.${pathname}`);
    const rootRelative = relative(root, filename);
    if (rootRelative === ".." || rootRelative.startsWith(`..${sep}`)) {
      response.writeHead(403).end();
      return;
    }
    const body = smokePages.has(pathname)
      ? smokePages.get(pathname)
      : await readFile(filename);
    response.writeHead(200, {
      "Content-Type":
        contentTypes[extname(pathname)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(body);
  } catch (error) {
    response.writeHead(error.code === "ENOENT" ? 404 : 400).end();
  }
});

let browser;
try {
  await new Promise((resolveListening, rejectListening) => {
    server.once("error", rejectListening);
    server.listen(0, "127.0.0.1", resolveListening);
  });
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless: true,
    args: ["--enable-unsafe-swiftshader"],
  });
  const context = await browser.newContext();
  context.setDefaultTimeout(30000);

  await builds.reduce(async (previous, build) => {
    await previous;
    const page = await context.newPage();
    const pageErrors = [];
    const failedRequests = [];
    const workers = new Set();
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("requestfailed", (request) => {
      failedRequests.push(`${request.url()}: ${request.failure()?.errorText}`);
    });
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (/\/[^/]*worker[^/]*\.mjs$/.test(url.pathname)) {
        workers.add(url.pathname);
      }
    });
    try {
      await page.goto(`${origin}/smoke-${build.name}.html`);
      await page.waitForFunction(
        () => globalThis.smokeReady || globalThis.smokeError,
      );
      const result = await page.evaluate(() => ({
        ready: globalThis.smokeReady,
        error: globalThis.smokeError,
        featureCount: globalThis.smokeFeatureCount,
      }));
      assert.equal(
        result.error,
        undefined,
        `${build.name}: ${result.error}; failed requests: ${failedRequests.join(", ")}`,
      );
      assert.equal(result.ready, true);
      assert.ok(result.featureCount > 0);
      assert.deepEqual(
        [...workers],
        [build.worker],
        `${build.name}: worker URL`,
      );
      const helperResults = await page.evaluate(() => {
        const Vector = globalThis.smokeVector;
        const original = Vector.getMaplibreWorkerUrl();
        const scriptUrl = new URL("/explicit/vector.js", location.href).href;
        const configured = new URL("/configured-worker.mjs", location.href)
          .href;
        try {
          Vector.setMaplibreWorkerUrl(configured);
          const setterGetter = Vector.getMaplibreWorkerUrl() === configured;
          const preserved =
            Vector.autoSetMaplibreWorkerUrl(scriptUrl) === false &&
            Vector.getMaplibreWorkerUrl() === configured;
          Vector.setMaplibreWorkerUrl("");
          const automatic =
            Vector.autoSetMaplibreWorkerUrl(scriptUrl) === true &&
            Vector.getMaplibreWorkerUrl() ===
              new URL("./maplibre-gl-worker.mjs", scriptUrl).href;
          return { setterGetter, preserved, automatic };
        } finally {
          Vector.setMaplibreWorkerUrl(original);
        }
      });
      assert.deepEqual(helperResults, {
        setterGetter: true,
        preserved: true,
        automatic: true,
      });
      assert.deepEqual(pageErrors, [], `${build.name}: page errors`);
      console.log(
        `PASS ${build.name}: rendered GeoJSON, ${build.worker}, URL helpers`,
      );
    } finally {
      await page.close();
    }
  }, Promise.resolve());

  const examples = (await readdir(resolve(root, "examples")))
    .filter((filename) => filename.endsWith(".html"))
    .sort()
    .map((filename) => `examples/${filename}`);
  examples.push("debug/edge-of-the-world.html");
  await examples.reduce(async (previous, example) => {
    await previous;
    const page = await context.newPage();
    const fatalErrors = [];
    page.on("pageerror", (error) => {
      if (
        error.name !== "Error" ||
        !/arcgis|api.?key|access.?token|unauthorized|tile|401|403/i.test(
          error.message,
        )
      ) {
        fatalErrors.push(error.message);
      }
    });
    try {
      const response = await page.goto(`${origin}/${example}`);
      assert.equal(response.status(), 200, example);
      await page.waitForFunction(() =>
        document.querySelector("#map")?.classList.contains("leaflet-container"),
      );
      await page.evaluate(
        () =>
          new Promise((resolveFrame) => {
            requestAnimationFrame(() => requestAnimationFrame(resolveFrame));
          }),
      );
      assert.deepEqual(fatalErrors, [], `${example}: fatal runtime errors`);
      console.log(`PASS ${example}: module imports and Leaflet startup`);
    } finally {
      await page.close();
    }
  }, Promise.resolve());
} finally {
  try {
    await browser?.close();
  } finally {
    server.closeAllConnections();
    await new Promise((resolveClosed) => {
      server.close(resolveClosed);
    });
  }
}
