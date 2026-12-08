import * as maplibregl from "maplibre-gl";

function getWorkerUrlFn() {
  return maplibregl && typeof maplibregl.getWorkerUrl === "function"
    ? maplibregl.getWorkerUrl
    : null;
}

function setWorkerUrlFn() {
  return maplibregl && typeof maplibregl.setWorkerUrl === "function"
    ? maplibregl.setWorkerUrl
    : null;
}

function getMaplibreVersion() {
  return maplibregl && typeof maplibregl.getVersion === "function"
    ? maplibregl.getVersion()
    : null;
}

/**
 * Returns true when the URL is already configured or when this helper can
 * infer and set one based on the plugin script URL.
 */
export function configureBundledMaplibreWorkerUrl(scriptUrl) {
  const getWorker = getWorkerUrlFn();
  const setWorker = setWorkerUrlFn();
  if (!getWorker || !setWorker) {
    return false;
  }

  if (getWorker()) {
    return true;
  }

  const resolvedScriptUrl = scriptUrl || detectCurrentScriptUrl();
  if (!resolvedScriptUrl || !isBundledPluginScriptUrl(resolvedScriptUrl)) {
    return false;
  }

  try {
    const workerUrl = new URL("maplibre-gl-worker.mjs", resolvedScriptUrl);
    const maplibreVersion = getMaplibreVersion();
    if (maplibreVersion) {
      workerUrl.searchParams.set("v", maplibreVersion);
    }
    setWorker(workerUrl.toString());
    return true;
  } catch {
    return false;
  }
}

export function setMaplibreWorkerUrl(workerUrl) {
  const setWorker = setWorkerUrlFn();
  if (!setWorker) {
    throw new Error(
      "MapLibre worker URL cannot be set because maplibre-gl is not loaded.",
    );
  }

  setWorker(workerUrl);
}

export function getMaplibreWorkerUrl() {
  const getWorker = getWorkerUrlFn();
  if (!getWorker) {
    return null;
  }

  return getWorker();
}

function detectCurrentScriptUrl() {
  if (typeof document === "undefined") {
    return null;
  }

  const currentScript = document.currentScript;
  if (currentScript && currentScript.src) {
    return currentScript.src;
  }

  const scripts = document.getElementsByTagName("script");
  if (scripts.length === 0) {
    return null;
  }

  const lastScript = scripts[scripts.length - 1];
  return lastScript.src || null;
}

function isBundledPluginScriptUrl(scriptUrl) {
  try {
    const url = new URL(scriptUrl, document.baseURI);
    // Auto worker setup is only for the current production browser build.
    return /esri-leaflet-vector\.js$/.test(url.pathname);
  } catch {
    return false;
  }
}
