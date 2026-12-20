// Shared original synthetic SNIRF backend;no vendor/customer recordings.
export function fixture() {
  const map = new Map(),
    calls = [],
    prefix = "/nirs";
  let closed = 0;
  const add = (
    path,
    value,
    shape = ArrayBuffer.isView(value) || Array.isArray(value)
      ? [value.length]
      : [],
    dtype = typeof value === "string"
      ? "A"
      : value instanceof Float32Array
        ? "<f"
        : value instanceof Int32Array
          ? "<i"
          : "<d",
  ) => {
    map.set(path, { value, shape, dtype });
  };
  add("/formatVersion", "1.1");
  for (const [key, value] of Object.entries({
    SubjectID: "one",
    MeasurementDate: "2025-01-02",
    MeasurementTime: "03:04:05",
    TimeUnit: "ms",
    LengthUnit: "mm",
    FrequencyUnit: "Hz",
  }))
    add(prefix + "/metaDataTags/" + key, value);
  add(prefix + "/probe/wavelengths", new Float64Array([760, 850]));
  add(prefix + "/probe/sourcePos3D", new Float64Array([0, 0, 0]), [1, 3]);
  add(prefix + "/probe/detectorPos3D", new Float64Array([30, 0, 0]), [1, 3]);
  add(prefix + "/probe/coordinateSystem", "host-origin");
  add(prefix + "/probe/sourceLabels", ["S1", "S1b"], [1, 2]);
  add(
    prefix + "/data1/dataTimeSeries",
    new Float32Array([1, 2, 3, 4, NaN, 6, 7, 8, 9, 10]),
    [5, 2],
  );
  add(prefix + "/data1/time", new Float64Array([0, 10, 21, 33, 48]));
  for (let i = 1; i <= 2; i++)
    for (const [key, value] of Object.entries({
      sourceIndex: 1,
      detectorIndex: 1,
      wavelengthIndex: i,
      dataType: 1,
      dataTypeIndex: 1,
      dataUnit: "counts",
      moduleIndex: 7,
    }))
      add(prefix + "/data1/measurementList" + i + "/" + key, value);
  add(prefix + "/stim1/name", "タスク");
  add(
    prefix + "/stim1/data",
    new Float64Array([0.1, 0.2, 1, 44, 0.5, 0.3, 0, 45]),
    [2, 4],
  );
  add(prefix + "/stim1/dataLabels", [
    "onset",
    "duration",
    "amplitude",
    "trial",
  ]);
  add(prefix + "/aux1/name", "ACCEL_X");
  add(prefix + "/aux1/dataUnit", "g");
  add(prefix + "/aux1/timeOffset", 12345);
  add(prefix + "/aux1/time", new Float64Array([1, 5, 9]));
  add(
    prefix + "/aux1/dataTimeSeries",
    new Float64Array([1, 2, 3, 4, 5, 6]),
    [3, 2],
  );
  add(prefix + "/vendor/custom", new Int32Array([2, 4, 6]));
  const groups = () => {
    const set = new Set(["/"]);
    for (const path of map.keys()) {
      let p = path;
      while ((p = p.slice(0, p.lastIndexOf("/")))) set.add(p);
    }
    return set;
  };
  const backend = {
    async list(path) {
      calls.push(["list", path]);
      const names = new Map();
      for (const p of [...groups(), ...map.keys()]) {
        const prefix = path === "/" ? "" : path;
        if (p.startsWith(prefix + "/")) {
          const tail = p.slice(prefix.length + 1);
          if (tail && !tail.includes("/"))
            names.set(tail, {
              name: tail,
              kind: map.has(p) ? "dataset" : "group",
            });
        }
      }
      return [...names.values()];
    },
    async describe(path) {
      const d = map.get(path);
      return {
        path,
        shape: d.shape,
        dtype: d.dtype,
        elementBytes:
          d.dtype === "A" ? 8 : d.dtype === "<f" || d.dtype === "<i" ? 4 : 8,
      };
    },
    async read(path, rows) {
      calls.push(["read", path, rows]);
      const d = map.get(path),
        value = d.value;
      if (rows) {
        const width = d.shape.slice(1).reduce((a, b) => a * b, 1);
        return value.slice(
          rows.start * width,
          (rows.start + rows.count) * width,
        );
      }
      return ArrayBuffer.isView(value)
        ? value.slice()
        : Array.isArray(value)
          ? [...value]
          : value;
    },
    close() {
      closed++;
    },
  };
  return {
    backend,
    map,
    calls,
    add,
    get closed() {
      return closed;
    },
  };
}
