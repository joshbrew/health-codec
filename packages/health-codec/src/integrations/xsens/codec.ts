import {
  MvnError,
  mvnWireProfile,
  type MvnDecodeOptions,
  type MvnHeader,
  type MvnPacket,
  type MvnVector3,
  type MvnQuaternion,
} from "./types.js";
export function mvnBound(value: number, min: number, max: number): number {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new MvnError("input");
  return value;
}
/** Decode exactly one modern MXTP datagram. Bounded linear scan,one owned byte copy,no dependency or implicit frame assembly. */
export function decodeMvnDatagram(
  input: Uint8Array,
  options: MvnDecodeOptions,
): MvnPacket {
  if (options.profile !== mvnWireProfile) throw new MvnError("input");
  const max = mvnBound(options.maxDatagramBytes ?? 65507, 32, 65507),
    maxString = mvnBound(options.maxStringBytes ?? 8192, 1, 65507),
    maxScale = mvnBound(options.maxScaleItems ?? 4096, 1, 4096);
  if (
    !(input instanceof Uint8Array) ||
    (typeof SharedArrayBuffer !== "undefined" &&
      input.buffer instanceof SharedArrayBuffer)
  )
    throw new MvnError("input");
  if (input.length > max) throw new MvnError("capacity");
  if (input.length < 24) throw new MvnError("format");
  const raw = new Uint8Array(input),
    view = new DataView(raw.buffer),
    type = String.fromCharCode(raw[4], raw[5]);
  if (
    raw[0] !== 77 ||
    raw[1] !== 88 ||
    raw[2] !== 84 ||
    raw[3] !== 80 ||
    !/^[0-9a-fA-F]{2}$/.test(type)
  )
    throw new MvnError("format");
  const header: MvnHeader = Object.freeze({
    type,
    sampleCounter: view.getUint32(6),
    datagramCounter: raw[10],
    fragmentIndex: raw[10] & 127,
    lastFragment: !!(raw[10] & 128),
    itemCount: raw[11],
    timeCodeMs: view.getUint32(12),
    characterId: raw[16],
    bodySegments: raw[17],
    props: raw[18],
    fingerSegments: raw[19],
    reserved: Object.freeze([raw[20], raw[21]]) as readonly [number, number],
    payloadBytes: view.getUint16(22),
  });
  if (header.payloadBytes !== raw.length - 24) throw new MvnError("format");
  let offset = 24;
  const ensure = (n: number) => {
    if (offset + n > raw.length) throw new MvnError("format");
  };
  const u32 = () => {
    ensure(4);
    const n = view.getUint32(offset);
    offset += 4;
    return n;
  };
  const u16 = () => {
    ensure(2);
    const n = view.getUint16(offset);
    offset += 2;
    return n;
  };
  const floats = (n: number) => {
    ensure(n * 4);
    const a: number[] = [];
    for (let i = 0; i < n; i++, offset += 4) a.push(view.getFloat32(offset));
    return Object.freeze(a);
  };
  const v3 = () => floats(3) as MvnVector3,
    q4 = () => floats(4) as MvnQuaternion;
  const string = () => {
    const n = u32();
    if (n > maxString) throw new MvnError("capacity");
    ensure(n);
    let s: string;
    try {
      s = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        raw.subarray(offset, offset + n),
      );
    } catch {
      throw new MvnError("format");
    }
    offset += n;
    return s;
  };
  const finite = (...arrays: readonly (readonly number[])[]) =>
    arrays.every((a) => a.every(Number.isFinite));
  const rows = <T>(bytes: number, read: () => T): readonly T[] => {
    if (header.payloadBytes !== header.itemCount * bytes)
      throw new MvnError("format");
    const items: T[] = [];
    for (let i = 0; i < header.itemCount; i++)
      items.push(Object.freeze(read()));
    return Object.freeze(items);
  };
  let data: MvnPacket["data"];
  switch (type) {
    case "01":
      data = {
        kind: "euler",
        segments: rows(28, () => {
          const segmentId = u32(),
            position = v3(),
            rotation = v3();
          return {
            segmentId,
            position,
            rotation,
            finite: finite(position, rotation),
          };
        }),
      };
      break;
    case "02":
    case "05":
      data = {
        kind: type === "02" ? "quaternion" : "unity",
        segments: rows(32, () => {
          const segmentId = u32(),
            position = v3(),
            orientation = q4();
          return {
            segmentId,
            position,
            orientation,
            finite: finite(position, orientation),
          };
        }),
      };
      break;
    case "03":
      data = {
        kind: "points",
        points: rows(16, () => {
          const pointId = u32(),
            position = v3();
          return { pointId, position, finite: finite(position) };
        }),
      };
      break;
    case "12": {
      const text = string();
      data = {
        kind: "metadata",
        text,
        lines: Object.freeze(
          text.split("\n").map((text) => {
            const at = text.indexOf(":");
            return Object.freeze(
              at < 0
                ? { text }
                : { text, name: text.slice(0, at), value: text.slice(at + 1) },
            );
          }),
        ),
      };
      break;
    }
    case "13": {
      const s = u32();
      if (s > maxScale) throw new MvnError("capacity");
      const segments = [];
      for (let i = 0; i < s; i++) {
        const name = string(),
          position = v3();
        segments.push(
          Object.freeze({ name, position, finite: finite(position) }),
        );
      }
      const p = u32();
      if (p + s > maxScale) throw new MvnError("capacity");
      const points = [];
      for (let i = 0; i < p; i++) {
        const segmentId = u16(),
          pointId = u16(),
          name = string(),
          flags = u32(),
          position = v3();
        points.push(
          Object.freeze({
            segmentId,
            pointId,
            name,
            flags,
            position,
            finite: finite(position),
          }),
        );
      }
      data = {
        kind: "scale",
        segments: Object.freeze(segments),
        points: Object.freeze(points),
      };
      break;
    }
    case "20":
      data = {
        kind: "joints",
        joints: rows(20, () => {
          const parentPointId = u32(),
            childPointId = u32(),
            rotation = v3();
          return {
            parentPointId,
            childPointId,
            rotation,
            finite: finite(rotation),
          };
        }),
      };
      break;
    case "21":
      data = {
        kind: "linear",
        segments: rows(40, () => {
          const segmentId = u32(),
            position = v3(),
            velocity = v3(),
            acceleration = v3();
          return {
            segmentId,
            position,
            velocity,
            acceleration,
            finite: finite(position, velocity, acceleration),
          };
        }),
      };
      break;
    case "22":
      data = {
        kind: "angular",
        segments: rows(44, () => {
          const segmentId = u32(),
            orientation = q4(),
            angularVelocity = v3(),
            angularAcceleration = v3();
          return {
            segmentId,
            orientation,
            angularVelocity,
            angularAcceleration,
            finite: finite(orientation, angularVelocity, angularAcceleration),
          };
        }),
      };
      break;
    case "23":
      data = {
        kind: "trackers",
        trackers: rows(68, () => {
          const segmentId = u32(),
            orientation = q4(),
            freeAcceleration = v3(),
            acceleration = v3(),
            angularVelocity = v3(),
            magneticField = v3();
          return {
            segmentId,
            orientation,
            freeAcceleration,
            acceleration,
            angularVelocity,
            magneticField,
            finite: finite(
              orientation,
              freeAcceleration,
              acceleration,
              angularVelocity,
              magneticField,
            ),
          };
        }),
      };
      break;
    case "24": {
      if (header.payloadBytes !== 12) throw new MvnError("format");
      const position = v3();
      data = { kind: "center-of-mass", position, finite: finite(position) };
      break;
    }
    case "25": {
      const text = string();
      if (!/^\d\d:[0-5]\d:[0-5]\d\.\d{3}$/.test(text))
        throw new MvnError("format");
      data = { kind: "time-code", text };
      break;
    }
    default:
      data = { kind: "unknown" };
      offset = raw.length;
  }
  if (offset !== raw.length) throw new MvnError("format");
  return Object.freeze({ header, data: Object.freeze(data), raw }) as MvnPacket;
}
