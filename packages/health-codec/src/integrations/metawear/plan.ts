import {
  MetaWearError,
  type MetaWearAcquisition,
  type MetaWearContext,
  type MetaWearModule,
} from "./types.js";
import {
  encodeMetaWearRegister as command,
  metaWearFusionOutputs,
} from "./codec.js";
export interface MetaWearPlan {
  readonly configure: readonly Uint8Array[];
  readonly start: readonly Uint8Array[];
  readonly stop: readonly Uint8Array[];
  readonly verify: readonly {
    module: number;
    register: number;
    payload: Uint8Array;
  }[];
  readonly context: MetaWearContext;
}
/** Validate a copied acquisition tree before any device is opened. Unknown options fail explicitly. */
export function snapshotMetaWearAcquisition(
  input: MetaWearAcquisition = {},
): MetaWearAcquisition {
  if (
    !input ||
    typeof input !== "object" ||
    Array.isArray(input) ||
    Object.keys(input).some(
      (k) =>
        ![
          "accelerometer",
          "gyroscope",
          "magnetometer",
          "fusion",
          "switch",
        ].includes(k),
    )
  )
    throw new MetaWearError("input");
  let a: MetaWearAcquisition;
  try {
    a = structuredClone(input);
  } catch {
    throw new MetaWearError("input");
  }
  for (const key of [
    "accelerometer",
    "gyroscope",
    "magnetometer",
    "fusion",
  ] as const) {
    const value = a[key];
    if (value === undefined) continue;
    const allowed =
      key === "fusion"
        ? ["mode", "outputs", "rangeG", "rangeDps"]
        : key === "accelerometer"
          ? ["rateHz", "rangeG", "packed"]
          : key === "gyroscope"
            ? ["rateHz", "rangeDps", "packed"]
            : ["rateHz", "packed"];
    if (
      !value ||
      typeof value !== "object" ||
      Array.isArray(value) ||
      Object.keys(value).some((k) => !allowed.includes(k))
    )
      throw new MetaWearError("input");
    if (
      key !== "fusion" &&
      "packed" in value &&
      typeof value.packed !== "boolean"
    )
      throw new MetaWearError("input");
  }
  if (a.switch !== undefined && a.switch !== true)
    throw new MetaWearError("input");
  if (
    a.accelerometer &&
    (![12.5, 25, 50, 100, 200, 400, 800, 1600].includes(
      a.accelerometer.rateHz,
    ) ||
      ![2, 4, 8, 16].includes(a.accelerometer.rangeG))
  )
    throw new MetaWearError("input");
  if (
    a.gyroscope &&
    (![25, 50, 100, 200, 400, 800, 1600, 3200].includes(a.gyroscope.rateHz) ||
      ![125, 250, 500, 1000, 2000].includes(a.gyroscope.rangeDps))
  )
    throw new MetaWearError("input");
  if (
    a.magnetometer &&
    ![2, 6, 8, 10, 15, 20, 25, 30].includes(a.magnetometer.rateHz)
  )
    throw new MetaWearError("input");
  if (a.fusion) {
    const f = a.fusion;
    if (
      a.accelerometer ||
      a.gyroscope ||
      a.magnetometer ||
      !["ndof", "imu-plus", "compass", "m4g"].includes(f.mode) ||
      ![2, 4, 8, 16].includes(f.rangeG) ||
      ![125, 250, 500, 1000, 2000].includes(f.rangeDps) ||
      !Array.isArray(f.outputs) ||
      !f.outputs.length ||
      f.outputs.length > 7 ||
      new Set(f.outputs).size !== f.outputs.length ||
      f.outputs.some((o) => !metaWearFusionOutputs.includes(o))
    )
      throw new MetaWearError("input");
  }
  return a;
}
/** Non-destructive,selected-module plan only. Does not reset board resources,clear logs,allocate timers or install disconnect macros. */
export function createMetaWearPlan(
  acquisition: MetaWearAcquisition,
  modules: readonly MetaWearModule[],
): MetaWearPlan {
  const a = snapshotMetaWearAcquisition(acquisition),
    configure: Uint8Array[] = [],
    start: Uint8Array[] = [],
    stop: Uint8Array[] = [],
    verify: { module: number; register: number; payload: Uint8Array }[] = [],
    context: {
      accelerometer?: MetaWearContext["accelerometer"];
      gyroscope?: MetaWearContext["gyroscope"];
      magnetometer?: MetaWearContext["magnetometer"];
      temperatureDrivers?: readonly number[];
    } = {};
  const byId = new Map(modules.map((m) => [m.module, m]));
  const require = (id: number, implementations: readonly number[]) => {
    const m = byId.get(id);
    if (!m?.present || !implementations.includes(m.implementation!))
      throw new MetaWearError("unsupported");
    return m;
  };
  const write = (id: number, reg: number, data: number[]) => {
    configure.push(command(id, reg, Uint8Array.from(data)));
    verify.push({ module: id, register: reg, payload: Uint8Array.from(data) });
  };
  const sensor = (
    id: number,
    reg: number,
    packedReg: number,
    packed: boolean,
    notify = true,
    packedAvailable = true,
  ) => {
    configure.push(command(id, reg, Uint8Array.of(0)));
    if (packedAvailable)
      configure.push(command(id, packedReg, Uint8Array.of(0)));
    if (notify)
      start.push(command(id, packed ? packedReg : reg, Uint8Array.of(1)));
    start.push(
      command(id, 2, Uint8Array.of(1, 0)),
      command(id, 1, Uint8Array.of(1)),
    );
    stop.push(
      command(id, 1, Uint8Array.of(0)),
      command(id, 2, Uint8Array.of(0, 1)),
    );
    if (notify)
      stop.push(command(id, packed ? packedReg : reg, Uint8Array.of(0)));
  };
  const acc = (
    rate: number,
    range: 2 | 4 | 8 | 16,
    packed = false,
    notify = true,
  ) => {
    const m = require(3, [1, 4]),
      implementation = m.implementation as 1 | 4;
    if (packed && implementation === 1 && m.revision! < 1)
      throw new MetaWearError("unsupported");
    configure.push(
      command(3, 1, Uint8Array.of(0)),
      command(3, 2, Uint8Array.of(0, 1)),
    );
    write(3, 3, [
      (implementation === 1 ? 0x20 : 0xa0) +
        [12.5, 25, 50, 100, 200, 400, 800, 1600].indexOf(rate) +
        5,
      implementation === 1
        ? { 2: 3, 4: 5, 8: 8, 16: 12 }[range]
        : [2, 4, 8, 16].indexOf(range),
    ]);
    context.accelerometer = { implementation, rangeG: range };
    sensor(
      3,
      4,
      implementation === 1 ? 28 : 5,
      packed,
      notify,
      implementation === 4 || m.revision! >= 1,
    );
  };
  const gyro = (
    rate: number,
    range: 125 | 250 | 500 | 1000 | 2000,
    packed = false,
    notify = true,
  ) => {
    const m = require(19, [0, 1]),
      implementation = m.implementation as 0 | 1;
    if (packed && implementation === 0 && m.revision! < 1)
      throw new MetaWearError("unsupported");
    configure.push(
      command(19, 1, Uint8Array.of(0)),
      command(19, 2, Uint8Array.of(0, 1)),
    );
    write(19, 3, [
      0x26 + [25, 50, 100, 200, 400, 800, 1600, 3200].indexOf(rate),
      [2000, 1000, 500, 250, 125].indexOf(range),
    ]);
    context.gyroscope = { implementation, rangeDps: range };
    sensor(
      19,
      implementation === 0 ? 5 : 4,
      implementation === 0 ? 7 : 5,
      packed,
      notify,
      implementation === 1 || m.revision! >= 1,
    );
  };
  const mag = (rate: number, packed = false, notify = true) => {
    const m = require(21, [0]);
    if (packed && m.revision! < 1) throw new MetaWearError("unsupported");
    configure.push(
      command(21, 1, Uint8Array.of(0)),
      command(21, 2, Uint8Array.of(0, 1)),
    );
    write(21, 4, [4, 14]);
    write(21, 3, [[10, 2, 6, 8, 15, 20, 25, 30].indexOf(rate)]);
    context.magnetometer = { implementation: 0, revision: m.revision! };
    sensor(21, 5, 9, packed, notify, m.revision! >= 1);
  };
  const temperature = byId.get(4);
  if (temperature?.present && temperature.implementation === 1)
    context.temperatureDrivers = [...temperature.extra];
  if (
    (a.accelerometer || a.gyroscope || a.magnetometer) &&
    byId.get(25)?.present
  )
    configure.push(
      command(25, 1, Uint8Array.of(0)),
      command(25, 3, Uint8Array.of(0, 127)),
    );
  if (a.accelerometer)
    acc(
      a.accelerometer.rateHz,
      a.accelerometer.rangeG,
      !!a.accelerometer.packed,
    );
  if (a.gyroscope)
    gyro(a.gyroscope.rateHz, a.gyroscope.rangeDps, !!a.gyroscope.packed);
  if (a.magnetometer) mag(a.magnetometer.rateHz, !!a.magnetometer.packed);
  if (a.switch) {
    require(1, [0]);
    start.push(command(1, 1, Uint8Array.of(1)));
    stop.push(command(1, 1, Uint8Array.of(0)));
  }
  if (a.fusion) {
    require(25, [0]);
    const f = a.fusion,
      mode = ["ndof", "imu-plus", "compass", "m4g"].indexOf(f.mode) + 1;
    configure.unshift(
      command(25, 1, Uint8Array.of(0)),
      command(25, 3, Uint8Array.of(0, 127)),
    );
    write(25, 2, [
      mode,
      [2, 4, 8, 16].indexOf(f.rangeG) |
        (([2000, 1000, 500, 250, 125].indexOf(f.rangeDps) + 1) << 4),
    ]);
    acc(
      f.mode === "compass" ? 25 : f.mode === "m4g" ? 50 : 100,
      f.rangeG,
      false,
      false,
    );
    if (mode <= 2) gyro(100, f.rangeDps, false, false);
    if (mode !== 2) mag(25, false, false);
    let mask = 0;
    for (let r = 4; r <= 10; r++)
      configure.push(command(25, r, Uint8Array.of(0)));
    for (const output of f.outputs) {
      const i = metaWearFusionOutputs.indexOf(output);
      mask |= 1 << i;
      start.push(command(25, i + 4, Uint8Array.of(1)));
    }
    start.push(
      command(25, 3, Uint8Array.of(mask, 0)),
      command(25, 1, Uint8Array.of(1)),
    );
    stop.unshift(
      command(25, 1, Uint8Array.of(0)),
      command(25, 3, Uint8Array.of(0, 127)),
      ...f.outputs.map((o) =>
        command(25, metaWearFusionOutputs.indexOf(o) + 4, Uint8Array.of(0)),
      ),
    );
  }
  return { configure, start, stop, verify, context };
}
