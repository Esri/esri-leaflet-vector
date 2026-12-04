import config from "../node_modules/esri-leaflet/profiles/base.js";

console.log("Building config for Esri Leaflet Vector: BASE PROFILE");
config.input = "src/EsriLeafletVector.js";
config.output.name = "L.esri.Vector";
config.output.format = "es";
delete config.output.name;
delete config.output.globals;

export default config;
