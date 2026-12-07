// export version
import packageInfo from "../package.json";
import {
  autoConfigureMaplibreWorkerUrl,
  getMaplibreWorkerUrl,
  setMaplibreWorkerUrl,
} from "./BundledMaplibreWorkerUrl.js";

autoConfigureMaplibreWorkerUrl();

const version = packageInfo.version;
export { version as VERSION };

export {
  VectorBasemapLayer,
  vectorBasemapLayer,
} from "./VectorBasemapLayer.js";
export { VectorTileLayer, vectorTileLayer } from "./VectorTileLayer.js";
export { EsriUtil as Util } from "./Util.js";
export { MaplibreGLJSLayer, maplibreGLJSLayer } from "./MaplibreGLLayer.js";
export {
  autoConfigureMaplibreWorkerUrl,
  getMaplibreWorkerUrl,
  setMaplibreWorkerUrl,
};
