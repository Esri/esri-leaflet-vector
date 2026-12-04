# Esri Leaflet Vector Tile Plugin

[![npm version][npm-img]][npm-url]
[![apache licensed](https://img.shields.io/badge/license-Apache-green.svg?style=flat-square)](https://raw.githubusercontent.com/Esri/esri-leaflet-vector/master/LICENSE)

[npm-img]: https://img.shields.io/npm/v/esri-leaflet-vector.svg?style=flat-square
[npm-url]: https://www.npmjs.com/package/esri-leaflet-vector

> A plugin for Esri Leaflet to visualize Vector tiles from ArcGIS Online.

## Example

Take a look at the [live demo](https://developers.arcgis.com/esri-leaflet/samples/showing-a-basemap/).

![Example Image](example.png)

```html
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Esri Leaflet Vector Basemap</title>
    <meta name="viewport" content="width=device-width, initial-scale=1" />

    <!-- Load Leaflet from CDN -->
    <link
      rel="stylesheet"
      href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
    />
    <script type="importmap">
      {
        "imports": {
          "leaflet": "https://unpkg.com/leaflet@1.9.4/dist/leaflet-src.esm.js",
          "esri-leaflet": "https://esm.sh/esri-leaflet@3.0.12/dist/esri-leaflet-debug.js?external=leaflet",
          "esri-leaflet-vector": "https://unpkg.com/esri-leaflet-vector@5.0.0/dist/esri-leaflet-vector-bundled.js"
        }
      }
    </script>

    <style>
      body {
        margin: 0;
        padding: 0;
      }

      #map {
        position: absolute;
        top: 0;
        bottom: 0;
        right: 0;
        left: 0;
      }
    </style>
  </head>

  <body>
    <div id="map"></div>

    <script type="module">
      import * as Leaflet from "leaflet";
      import * as EsriLeaflet from "esri-leaflet";
      import * as Vector from "esri-leaflet-vector";

      const L = { ...Leaflet, esri: { ...EsriLeaflet, Vector } };
      var map = L.map("map").setView([40.706, -73.926], 14);

      L.esri.Vector.vectorBasemapLayer("arcgis/outdoor", {
        apikey: "< YOUR VALID API KEY HERE >",
      }).addTo(map);
    </script>
  </body>
</html>
```

## ESM Builds and Workers

Version 5 uses ESM, not classic script globals. The CDN example above requires
the version 5 release to be published. For local development, use the import maps
in `examples/quickstart-dev.html` and `examples/quickstart-prod.html` over HTTP.
The examples construct a page-local `L` object; the library does not modify globals.
Esri Leaflet's UMD distribution is converted to ESM by esm.sh with Leaflet external
so the application and both plugins share one Leaflet instance.

- `npm run build-dev` builds the unminified debug module with MapLibre external.
- `npm run build` builds debug and minified production sequentially, then copies the worker and the legacy-named ESM bundle.
- `npm run dev` builds and watches debug; `npm start` builds and watches both outputs.
- `npm run test:browser` checks both builds, worker rendering, and all example imports in Chromium.
- `npm pack` and `npm publish` build first and include the worker and source maps.

The package's default import uses the external-dependency debug module. To supply
your own compatible MapLibre version in a browser, map `maplibre-gl` to its ESM URL
and `esri-leaflet-vector` to `dist/esri-leaflet-vector-debug.js`. With a bundler,
install the peer dependencies and import `esri-leaflet-vector` normally.
For CDN usage with MapLibre included, use `dist/esri-leaflet-vector-bundled.js`;
only Leaflet and Esri Leaflet need import-map entries. Mapping `maplibre-gl` does
not replace the MapLibre embedded in that build. The legacy `dist/esri-leaflet-vector.js`
filename is also ESM, not a global script.

MapLibre resolves its default worker relative to its ESM module URL. The production
worker is published beside the bundle; an external MapLibre uses its own worker.
Keep the worker version matched to the MapLibre version and allow it in your CSP.
An empty `getMaplibreWorkerUrl()` means native default resolution is in use.
To override it before adding a layer:

```js
import { setMaplibreWorkerUrl, vectorBasemapLayer } from "esri-leaflet-vector";

setMaplibreWorkerUrl("https://example.com/maplibre-gl-worker.mjs");
vectorBasemapLayer("arcgis/outdoor", {
  apiKey: "...",
  maplibreWorkerUrl: "https://example.com/maplibre-gl-worker.mjs",
}).addTo(map);
```

Use either the setter or the layer option; both configure the shared MapLibre
worker pool, not a separate pool per layer. Alternatively,
`autoSetMaplibreWorkerUrl(moduleUrl)` resolves a colocated worker from an explicit
absolute module URL without replacing an existing setting. With no URL it leaves
MapLibre's native resolution unchanged. The worker is also available through the
package export `esri-leaflet-vector/dist/maplibre-gl-worker.mjs` for bundler URL handling.

## API Reference

### [`L.esri.Vector.vectorBasemapLayer`](https://developers.arcgis.com/esri-leaflet/api-reference/layers/vector-basemap/)

For rendering basemap layers which use the Esri Basemap Styles API internally. Extends [L.Layer](https://leafletjs.com/reference#layer).

```javascript
// example using an Esri Basemap Styles API name
L.esri.Vector.vectorBasemapLayer("arcgis/outdoor", {
  // provide either `apikey` or `token`
  apikey: "...",
  token: "...",
}).addTo(map);
```

```javascript
// example using an ITEM_ID
L.esri.Vector.vectorBasemapLayer("ITEM_ID", {
  // provide either `apikey` or `token`
  apikey: "...",
  token: "...",
}).addTo(map);
```

#### Basemap Names

Please see [the documentation](https://developers.arcgis.com/esri-leaflet/api-reference/layers/vector-basemap/#vector-basemaps) for a list of basemap names you can use (`ArcGIS:Streets`, `ArcGIS:DarkGray`, `ArcGIS:Imagery:Standard`, `OSM:Standard`, etc).

### [`L.esri.Vector.vectorTileLayer`](https://developers.arcgis.com/esri-leaflet/api-reference/layers/vector-layer/)

For custom vector tiles layers published from user data. Extends [L.Layer](https://leafletjs.com/reference#layer).

:warning: This only supports services using the Web Mercator projection because it [relies directly upon `maplibre-gl-js`](#dependencies). Otherwise, the layer is not guaranteed to display properly. More information is available at [Maplibre custom coordinate system](https://maplibre.org/roadmap/non-mercator-projection/).

```javascript
// example using an ITEM_ID
L.esri.Vector.vectorTileLayer("ITEM_ID", {
  // optional: provide either `apikey` or `token` if not public
  apikey: "...",
  token: "...",

  // optional: if your layer is not hosted on ArcGIS Online,
  // change `portalUrl` to the ArcGIS Enterprise base url
  // (this is necessary when specifying an ITEM_ID)
  portalUrl: "https://www.arcgis.com", // default value

  // optional: customize the style with a function that gets the default style from the service
  // and returns the new style to be used
  style: (style) => {
    return newStyle;
  },
}).addTo(map);
```

```javascript
// example using a VectorTileServer SERVICE_URL
L.esri.Vector.vectorTileLayer("SERVICE_URL", {
  // optional: provide either `apikey` or `token` if not public
  apikey: "...",
  token: "...",

  // optional: if your layer is not hosted on ArcGIS Online,
  // change `portalUrl` to the ArcGIS Enterprise base url
  // (this may not be necessary when specifying a SERVICE_URL)
  portalUrl: "https://www.arcgis.com", // default value

  // optional: set by default to `false` for performance reasons
  // set to `true` to resolve WebGL printing issues in Firefox
  preserveDrawingBuffer: false, // default value

  // optional: customize the style with a function that gets the default style from the service
  // and returns the new style to be used
  style: (style) => {
    return newStyle;
  },
}).addTo(map);
```

## Development Instructions

### Quickstart Development Instructions

1. [Fork and clone this repo](https://help.github.com/articles/fork-a-repo).
2. `cd` into the `esri-leaflet-vector` folder.
3. Install the dependencies with `npm install`.
4. Run `npm run dev` to compile the raw source inside a newly created `dist` folder and start up a development web server.
   - Alternatively, run `npm run start` to compile raw source code into both "debug" and "production" versions. This process will take longer to compile when saving your local changes to source code. Recommended only when building for production.
5. Open `examples/quickstart-dev.html` to see local changes in action.

### Advanced Development Instructions

1. [Fork and clone this repo](https://help.github.com/articles/fork-a-repo).
2. `cd` into the `esri-leaflet-vector` folder.
3. Install the dependencies with `npm install`.
4. Run `npm run build` to compile the raw source inside a newly created `dist` folder.
5. Run `npm test` from the command line to execute tests.
6. Open `examples/quickstart-dev.html` or `examples/quickstart-prod.html` to see local changes in action.
7. Create a [pull request](https://help.github.com/articles/creating-a-pull-request) if you'd like to share your work.

## Dependencies

- Leaflet version [1.5.0](https://github.com/Leaflet/Leaflet/releases/tag/v1.5.0) (or higher) is required.
- Esri Leaflet [2.3.0](https://github.com/Esri/esri-leaflet/releases/tag/v2.3.0) (or higher) is required.
- [maplibre-gl-js](https://github.com/maplibre/maplibre-gl-js/)

## Resources

- [ArcGIS for Developers](http://developers.arcgis.com)
- [ArcGIS REST Services](http://resources.arcgis.com/en/help/arcgis-rest-api/)
- [@Esri](http://twitter.com/esri)

## Issues

Find a bug or want to request a new feature? Please let us know by submitting an [issue](https://github.com/Esri/esri-leaflet-vector/issues).

Please take a look at previous issues on [Esri Leaflet](https://github.com/Esri/esri-leaflet-vector/issues?labels=FAQ&milestone=&page=1&state=closed) and Esri Leaflet [Vector](https://github.com/Esri/esri-leaflet-vector/issues) that resolve common problems.

You can also post issues on the [GIS Stack Exchange](http://gis.stackexchange.com/questions/ask?tags=esri-leaflet,leaflet) an/or the [Esri Leaflet place](https://geonet.esri.com/discussion/create.jspa?sr=pmenu&containerID=1841&containerType=700&tags=esri-leaflet,leaflet) on GeoNet.

## Contributing

Esri welcomes contributions from anyone and everyone. Please see our [guidelines for contributing](https://github.com/Esri/esri-leaflet/blob/master/CONTRIBUTING.md).

## [Terms](https://github.com/Esri/esri-leaflet#terms)

## Licensing

Copyright &copy; 2016-2020 Esri

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

> http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

A copy of the license is available in the repository's [LICENSE](./LICENSE) file.
