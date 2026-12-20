import { HealthImportError as E } from "../../files/binary.js";
import type {
  AmtiBsfHeader,
  AmtiBsfMainHeader,
  AmtiBsfInstrumentHeader,
} from "./types.js";
const view = (b: Uint8Array) =>
  new DataView(b.buffer, b.byteOffset, b.byteLength);
const text = (b: Uint8Array, at: number, n: number) => {
  let s = "";
  for (const v of b.subarray(at, at + n)) {
    if (v === 0) break;
    s += String.fromCharCode(v);
  }
  return s;
};
export function amtiMain(raw: Uint8Array): AmtiBsfMainHeader {
  if (raw.length !== 968) throw new E("format");
  const v = view(raw),
    i = (n: number) => v.getInt32(n, true),
    d = (n: number) => v.getFloat64(n, true);
  if (i(0) !== 968) throw new E("unsupported");
  return Object.freeze({
    size_header: 968,
    num_of_plats: i(4),
    num_of_instrs: i(8),
    name: text(raw, 12, 100),
    test_date: text(raw, 112, 12),
    sub_dob: text(raw, 124, 12),
    weight: d(136),
    height: d(144),
    sex: text(raw, 152, 4),
    trl_num: i(156),
    trl_lth: d(160),
    zmth: i(168),
    wtmth: i(172),
    delayks: i(176),
    trigmth: i(180),
    trigchan: i(184),
    pre_trig: i(188),
    post_trig: i(192),
    trigval: d(196),
    rate: i(208),
    protocol: text(raw, 212, 150),
    test_type: text(raw, 362, 200),
    cmnfl: text(raw, 562, 150),
    trldscfl: text(raw, 712, 150),
    test_by: text(raw, 862, 100),
    units: i(964),
    raw,
  });
}
function instrument(raw: Uint8Array): AmtiBsfInstrumentHeader {
  const v = view(raw),
    i = (n: number) => v.getInt32(n, true),
    f = (n: number) => v.getFloat32(n, true),
    a = (at: number, n: number, int = false) =>
      Object.freeze(
        Array.from({ length: n }, (_, j) =>
          int ? i(at + 4 * j) : f(at + 4 * j),
        ),
      );
  if (i(0) !== 948) throw new E("unsupported");
  if (i(32) < 1 || i(32) > 32) throw new E("format");
  return Object.freeze({
    size_header: 948,
    ser_num: i(4),
    layout_num: i(8),
    model: text(raw, 12, 20),
    num_chans: i(32),
    tr_strt_chan: i(36),
    tr_end_chan: i(40),
    data_strt_chan: i(44),
    data_end_chan: i(48),
    length: f(52),
    width: f(56),
    offset: a(60, 3),
    sens: a(72, 32),
    chans: a(200, 32, true),
    coord: a(328, 16),
    interdist: a(392, 3),
    ampgain: a(404, 32),
    extvoltage: a(532, 32),
    acqrange: a(660, 32),
    zero_period: f(788),
    latency_period: f(792),
    trigger_time: f(796),
    end_time: f(800),
    post_trig_time: f(804),
    zero: a(808, 32, true),
    rate: i(936),
    trig_val: f(940),
    end_val: f(944),
    raw,
  });
}
/** Exact observed105 layout only. Native channel maps and unit flags are metadata,not a coordinate/unit transform. */
export function amtiHeader(raw: Uint8Array, maxRows: number): AmtiBsfHeader {
  if (
    !(raw instanceof Uint8Array) ||
    !(raw.buffer instanceof ArrayBuffer) ||
    raw.length < 1920 ||
    raw.length > 61644 ||
    raw.buffer.byteLength > 61644
  )
    throw new E("format");
  if (view(raw).getInt32(0, true) !== 105) throw new E("unsupported");
  const main = amtiMain(raw.subarray(4, 972)),
    count = main.num_of_plats + main.num_of_instrs;
  if (
    main.num_of_plats < 0 ||
    main.num_of_instrs < 0 ||
    count < 1 ||
    count > 64 ||
    raw.length !== 972 + 948 * count
  )
    throw new E("format");
  const instruments = Object.freeze(
    Array.from({ length: count }, (_, j) =>
      instrument(raw.subarray(972 + j * 948, 972 + (j + 1) * 948)),
    ),
  );
  const sampleCount = main.trl_lth * main.rate;
  if (
    main.rate <= 0 ||
    !Number.isFinite(main.trl_lth) ||
    main.trl_lth < 0 ||
    !Number.isSafeInteger(sampleCount)
  )
    throw new E("format");
  if (sampleCount > maxRows) throw new E("capacity");
  return Object.freeze({
    profile: "bsf105-968-948-le",
    version: 105,
    main,
    instruments,
    channels: instruments.reduce((n, i) => n + i.num_chans, 0),
    sampleCount,
    dataOffset: raw.length,
    raw,
  });
}

/** Validate a custom connector against the canonical raw-backed native header
 * once at setup. Unknown extra fields are not assigned native meaning. */
export function validateAmtiBsfHeader(h: AmtiBsfHeader): AmtiBsfHeader {
  let parsed: AmtiBsfHeader;
  try {
    parsed = amtiHeader(h?.raw, 10000000);
  } catch {
    throw new E("format");
  }
  const same = (a: unknown, b: unknown): boolean => {
    if (b instanceof Uint8Array)
      return (
        a instanceof Uint8Array &&
        a.buffer instanceof ArrayBuffer &&
        a.buffer.byteLength <= 61644 &&
        a.length === b.length &&
        b.every((n, j) => a[j] === n)
      );
    if (Array.isArray(b))
      return (
        Array.isArray(a) &&
        a.length === b.length &&
        b.every((n, j) => same(a[j], n))
      );
    if (b && typeof b === "object")
      return (
        !!a &&
        typeof a === "object" &&
        Object.entries(b).every(([k, v]) =>
          same((a as Record<string, unknown>)[k], v),
        )
      );
    return Object.is(a, b);
  };
  if (!same(h, parsed)) throw new E("format");
  return h;
}
