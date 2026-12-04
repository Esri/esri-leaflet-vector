describe("MapLibre worker URL", () => {
  let originalWorkerUrl;

  beforeEach(() => {
    originalWorkerUrl = L.esri.Vector.getMaplibreWorkerUrl();
    L.esri.Vector.setMaplibreWorkerUrl("");
  });

  afterEach(() => {
    L.esri.Vector.setMaplibreWorkerUrl(originalWorkerUrl);
  });

  it("should leave native ESM resolution unchanged without an explicit URL", () => {
    expect(L.esri.Vector.autoSetMaplibreWorkerUrl()).to.equal(false);
    expect(L.esri.Vector.getMaplibreWorkerUrl()).to.equal("");
  });

  it("should resolve a worker beside the supplied module URL", () => {
    expect(
      L.esri.Vector.autoSetMaplibreWorkerUrl(
        "https://example.com/dist/vector.js?version=5",
      ),
    ).to.equal(true);
    expect(L.esri.Vector.getMaplibreWorkerUrl()).to.equal(
      "https://example.com/dist/maplibre-gl-worker.mjs",
    );
  });

  it("should preserve a worker URL configured by the application", () => {
    const workerUrl = "https://example.com/custom-worker.mjs";
    L.esri.Vector.setMaplibreWorkerUrl(workerUrl);

    expect(
      L.esri.Vector.autoSetMaplibreWorkerUrl("https://other.example/vector.js"),
    ).to.equal(false);
    expect(L.esri.Vector.getMaplibreWorkerUrl()).to.equal(workerUrl);
  });
});
