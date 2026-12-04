import config from "./base.js";
console.log("Building config for Esri Leaflet Vector: DEBUG PROFILE");
config.external.push("maplibre-gl");

config.output.file = "dist/esri-leaflet-vector-debug.js";
config.output.sourcemap = true;

export default config;
