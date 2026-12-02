import "leaflet/dist/leaflet.css";
import * as Leaflet from "leaflet";
import * as EsriLeaflet from "esri-leaflet";
import sinon from "sinon";
import * as EsriLeafletVector from "../dist/esri-leaflet-vector-debug.js";

globalThis.sinon = sinon;
globalThis.L = Leaflet;
globalThis.L.esri = { ...EsriLeaflet };

// Keep current specs unchanged by wiring ESM exports onto the existing global API surface.
globalThis.L.esri.Vector = EsriLeafletVector;
