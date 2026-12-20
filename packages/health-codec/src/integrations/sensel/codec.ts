import {
  SenselError,
  senselProfile,
  type SenselContext,
  type SenselGrid,
  type SenselFrame,
  type SenselContact,
  type SenselContactRaw,
} from "./types.js";
export const senselBound = (n: number, min: number, max: number) => {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new SenselError("input");
  return n;
};
function owned(bytes: Uint8Array, min = 0, max = 65535) {
  if (
    !(bytes instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      bytes.buffer instanceof SharedArrayBuffer)
  )
    throw new SenselError("input");
  if (bytes.length < min || bytes.length > max)
    throw new SenselError("capacity");
  return new Uint8Array(bytes);
}
export function senselContext(input: SenselContext): Readonly<SenselContext> {
  if (input?.profile !== senselProfile || !input.shifts)
    throw new SenselError("input");
  const compression = owned(input.compression, 6, 6);
  for (const k of ["dims", "force", "area", "angle", "time"] as const)
    senselBound(input.shifts[k], 0, 15);
  senselGrid(compression);
  return Object.freeze({
    profile: senselProfile,
    compression,
    shifts: Object.freeze({
      dims: input.shifts.dims,
      force: input.shifts.force,
      area: input.shifts.area,
      angle: input.shifts.angle,
      time: input.shifts.time,
    }),
  });
}
export function senselGrid(bytes: Uint8Array): SenselGrid {
  if (
    bytes.length !== 6 ||
    bytes[0] !== 0 ||
    bytes[1] !== 0 ||
    !(
      (bytes[2] === 93 &&
        bytes[3] === 53 &&
        bytes[4] === 2 &&
        bytes[5] === 2) ||
      (bytes[2] === 47 && bytes[3] === 27 && bytes[4] === 4 && bytes[5] === 4)
    )
  )
    throw new SenselError("unsupported");
  return Object.freeze({
    columns: bytes[2],
    rows: bytes[3],
    xScale: bytes[4],
    yScale: bytes[5],
    sensorColumns: 185,
    sensorRows: 105,
  });
}
/** Native request builders;fixed payload checksum excludes the command header. No variable writes/firmware controls. */
export function senselReadCommand(address: number, size: number): Uint8Array {
  return Uint8Array.of(
    0x81,
    senselBound(address, 0, 255),
    senselBound(size, 0, 255),
  );
}
export function senselWriteCommand(
  address: number,
  payload: Uint8Array,
): Uint8Array {
  senselBound(address, 0, 255);
  const bytes = owned(payload, 1, 255),
    out = new Uint8Array(bytes.length + 4);
  out.set([1, address, bytes.length]);
  out.set(bytes, 3);
  out[out.length - 1] = bytes.reduce((s, b) => (s + b) & 255, 0);
  return out;
}
/** Exact fixed/variable read reply including checksum. Native NACK/other response types are explicit errors. */
export function decodeSenselReply(
  bytes: Uint8Array,
  address: number,
  size: number,
): Uint8Array {
  const raw = owned(bytes, 5, 65541);
  senselBound(address, 0, 255);
  senselBound(size, 0, 255);
  const variable = size === 0,
    header = variable ? 5 : 4;
  if (
    raw[0] !== (variable ? 3 : 1) ||
    raw[1] !== address ||
    (variable && raw[2] !== 0)
  )
    throw new SenselError("format");
  const n = raw[header - 2] | (raw[header - 1] << 8);
  if ((!variable && n !== size) || raw.length !== header + n + 1)
    throw new SenselError("format");
  const payload = raw.subarray(header, header + n);
  if (payload.reduce((s, b) => (s + b) & 255, 0) !== raw[raw.length - 1])
    throw new SenselError("format");
  return new Uint8Array(payload);
}
/** Original bounded decoder. Low-resolution counts/labels stay native;no grid fallback,interpolation,thresholding or firmware-ellipse replacement. */
export function decodeSenselFrame(
  bytes: Uint8Array,
  input: SenselContext,
): SenselFrame {
  return decodeSenselFrameChecked(bytes, senselContext(input));
}
export function decodeSenselFrameChecked(
  bytes: Uint8Array,
  context: Readonly<SenselContext>,
): SenselFrame {
  const raw = owned(bytes, 6),
    d = new DataView(raw.buffer);
  let p = 6;
  const contentMask = raw[0];
  if (contentMask & ~15) throw new SenselError("unsupported");
  const take = (n: number) => {
    if (p + n > raw.length) throw new SenselError("format");
    const at = p;
    p += n;
    return at;
  };
  const u16 = () => d.getUint16(take(2), true),
    i16 = () => d.getInt16(take(2), true);
  const varint = () => {
    const first = raw[take(1)];
    return first & 128 ? (first & 127) | (raw[take(1)] << 7) : first;
  };
  const dims = 2 ** context.shifts.dims,
    force = 2 ** context.shifts.force,
    area = 2 ** context.shifts.area,
    angle = 2 ** context.shifts.angle;
  let contactMask: number | undefined,
    contacts: SenselContact[] | undefined,
    accelerometer: Int16Array | undefined;
  if (contentMask & 4) {
    contactMask = raw[take(1)];
    const count = raw[take(1)];
    if (contactMask & ~15) throw new SenselError("unsupported");
    if (count > 16) throw new SenselError("capacity");
    contacts = [];
    for (let n = 0; n < count; n++) {
      const id = raw[take(1)],
        state = raw[take(1)],
        x = u16(),
        y = u16(),
        f = u16(),
        a = u16();
      const native: SenselContactRaw = {
        id,
        state,
        x,
        y,
        force: f,
        area: a,
        ...(contactMask & 1
          ? { ellipse: { orientation: i16(), major: u16(), minor: u16() } }
          : {}),
        ...(contactMask & 2
          ? { deltas: { x: i16(), y: i16(), force: i16(), area: i16() } }
          : {}),
        ...(contactMask & 4
          ? { box: { minX: u16(), minY: u16(), maxX: u16(), maxY: u16() } }
          : {}),
        ...(contactMask & 8
          ? { peak: { x: u16(), y: u16(), force: u16() } }
          : {}),
      };
      contacts.push({
        raw: native,
        id,
        state,
        stateName:
          state < 4
            ? (["invalid", "start", "move", "end"] as const)[state]
            : "unknown",
        xMm: x / dims,
        yMm: y / dims,
        forceGrams: f / force,
        area: a / area,
        areaUnit: "native-unspecified",
        ...(native.ellipse
          ? {
              ellipse: {
                orientationDegrees: native.ellipse.orientation / angle,
                majorMm: native.ellipse.major / dims,
                minorMm: native.ellipse.minor / dims,
              },
            }
          : {}),
        ...(native.deltas
          ? {
              deltas: {
                xMm: native.deltas.x / dims,
                yMm: native.deltas.y / dims,
                forceGrams: native.deltas.force / force,
                area: native.deltas.area / area,
              },
            }
          : {}),
        ...(native.box
          ? {
              box: {
                minXMm: native.box.minX / dims,
                minYMm: native.box.minY / dims,
                maxXMm: native.box.maxX / dims,
                maxYMm: native.box.maxY / dims,
              },
            }
          : {}),
        ...(native.peak
          ? {
              peak: {
                sdkX: native.peak.x / dims,
                sdkY: native.peak.y / dims,
                forceGrams: native.peak.force / force,
                coordinateUnit: "native-unspecified" as const,
              },
            }
          : {}),
      });
    }
  }
  if (contentMask & 8) accelerometer = Int16Array.of(i16(), i16(), i16());
  let forceImage: SenselFrame["forceImage"], labels: SenselFrame["labels"];
  if (contentMask & 3) {
    const grid = senselGrid(context.compression),
      count = grid.columns * grid.rows;
    if (contentMask & 1) {
      const rawCounts = new Uint16Array(count),
        base = varint();
      let i = 0,
        zeros = true;
      while (i < count) {
        const value = varint();
        if (zeros) {
          if (i + value > count) throw new SenselError("format");
          i += value;
          zeros = false;
        } else if (value === 0) zeros = true;
        else rawCounts[i++] = base + value;
      }
      const values = new Float32Array(count);
      for (let i = 0; i < count; i++) values[i] = rawCounts[i] / force;
      forceImage = {
        grid,
        rawCounts,
        values,
        unit: "sdk-grams",
        forceScale: force,
        interpolation: "none",
      };
    }
    if (contentMask & 2) {
      const values = new Uint8Array(count);
      let i = 0,
        background = true;
      while (i < count) {
        const length = varint();
        let value = 255;
        if (background) background = false;
        else {
          const code = raw[take(1)];
          value = code & 127;
          background = code < 128;
        }
        if (i + length > count) throw new SenselError("format");
        values.fill(value, i, i + length);
        i += length;
      }
      labels = { grid, values, background: 255, interpolation: "none" };
    }
  }
  if (p !== raw.length) throw new SenselError("format");
  return {
    contentMask,
    rollingCounter: raw[1],
    timestamp: d.getUint32(2, true),
    timestampUnit: "native-tick",
    raw,
    contactMask,
    contacts,
    accelerometer,
    forceImage,
    labels,
  };
}
