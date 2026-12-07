import terser from "@rollup/plugin-terser";
import { readFileSync } from "node:fs";
import config from "./base.js";

config.output.file = "dist/esri-leaflet-vector.js";
config.output.sourcemap = true;

const copyMaplibreWorkerPlugin = {
  name: "copy-maplibre-worker",
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "maplibre-gl-worker.mjs",
      source: readFileSync(
        "node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs",
        "utf8",
      ),
    });
  },
};

// use a Regex to preserve copyright text
config.plugins.push(copyMaplibreWorkerPlugin);
config.plugins.push(terser({ format: { comments: /Institute, Inc/ } }));

export default config;
