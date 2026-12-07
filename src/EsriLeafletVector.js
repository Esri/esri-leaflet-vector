// export version
import packageInfo from "../package.json";
import {
  autoSetMaplibreWorkerUrl,
  getMaplibreWorkerUrl,
  setMaplibreWorkerUrl,
} from "./MaplibreWorkerUrl.js";

autoSetMaplibreWorkerUrl();

const version = packageInfo.version;
export { version as VERSION };

export {
  VectorBasemapLayer,
  vectorBasemapLayer,
} from "./VectorBasemapLayer.js";
export { VectorTileLayer, vectorTileLayer } from "./VectorTileLayer.js";
export { EsriUtil as Util } from "./Util.js";
export { MaplibreGLJSLayer, maplibreGLJSLayer } from "./MaplibreGLLayer.js";
export { autoSetMaplibreWorkerUrl, getMaplibreWorkerUrl, setMaplibreWorkerUrl };
