import terser from "@rollup/plugin-terser";
import config from "./base.js";
console.log("Building config for Esri Leaflet Vector: PRODUCTION PROFILE");
config.output.file = "dist/esri-leaflet-vector-bundled.js";
config.output.sourcemap = true;

// use a Regex to preserve copyright text
config.plugins.push(terser({ format: { comments: /Institute, Inc/ } }));

export default config;
