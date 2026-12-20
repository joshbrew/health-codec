import {
  decodeOscDatagram,
  oscNumbers,
  OscError,
  oscBound,
  type OscMessage,
} from "../../local/osc.js";
import {
  ViconError,
  viconOscProfile,
  type ViconOscDecodeOptions,
  type ViconOscPacket,
  type ViconRecord,
  type ViconFrame,
  type ViconVector3,
  type ViconMatrix3,
} from "./types.js";
export function viconBound(n: number, min: number, max: number) {
  try {
    return oscBound(n, min, max);
  } catch {
    throw new ViconError("input");
  }
}
/** Exact modern Tracker OSC data profile. One root bundle and one frame declaration;all native messages,timetags and bytes survive. */
export function decodeViconOscDatagram(
  input: Uint8Array,
  options: ViconOscDecodeOptions,
): ViconOscPacket {
  if (options.profile !== viconOscProfile) throw new ViconError("input");
  const maxValues = viconBound(options.maxValuesPerMessage ?? 4096, 12, 16384);
  try {
    const decoded = decodeOscDatagram(input, options);
    if (decoded.kind !== "bundle") throw new ViconError("format");
    const numeric = (m: OscMessage, pattern: RegExp) => {
      if (!pattern.test(m.typeTags)) throw new ViconError("format");
      return oscNumbers(m, maxValues + 1);
    };
    const vector = (n: readonly (number | bigint)[]) =>
      Object.freeze([...n]) as readonly number[];
    const finite = (v: readonly (number | bigint)[]) =>
      v.every((x) => typeof x === "bigint" || Number.isFinite(x));
    const records: ViconRecord[] = [];
    let frame: ViconFrame | undefined;
    for (const native of decoded.messages) {
      const path = native.address.split("/");
      let record: ViconRecord;
      if (native.address === "/vicon/frame") {
        if (frame) throw new ViconError("format");
        const n = numeric(native, /^,[ih]f(?:i{9})?$/);
        const timecode =
          n.length === 11
            ? Object.freeze({
                hours: n[2] as number,
                minutes: n[3] as number,
                seconds: n[4] as number,
                frames: n[5] as number,
                subframes: n[6] as number,
                fieldFlag: n[7] as number,
                standard: n[8] as number,
                subframesPerFrame: n[9] as number,
                userBits: n[10] as number,
              })
            : undefined;
        frame = Object.freeze({
          kind: "frame",
          numberType: native.typeTags[1],
          frameNumber: n[0],
          frameRate: n[1] as number,
          timecode,
          finite: finite(n),
          native,
        }) as ViconFrame;
        record = frame;
      } else if (
        path[1] === "vicon" &&
        (path[2] === "seg" || path[2] === "marker") &&
        (path.length === 4 || path.length === 5) &&
        path.slice(3).every(Boolean)
      ) {
        const segment = path[2] === "seg",
          n = numeric(native, segment ? /^,f{12}$/ : /^,f{3}$/),
          name = path.at(-1)!,
          subject = path.length === 5 ? path[3] : undefined,
          translation = vector(n.slice(0, 3)) as ViconVector3;
        record = segment
          ? {
              kind: "segment",
              subject,
              name,
              translation,
              rotation: vector(n.slice(3)) as ViconMatrix3,
              finite: finite(n),
              unit: "native-unspecified",
              coordinateFrame: "native-global-unmodified",
              native,
            }
          : {
              kind: "marker",
              subject,
              name,
              translation,
              finite: finite(n),
              unit: "native-unspecified",
              native,
            };
      } else if (
        path[1] === "vicon" &&
        path[2] === "unlabeled" &&
        path.length === 4 &&
        /^\d+$/.test(path[3])
      ) {
        const n = numeric(native, /^,f{3}$/);
        record = {
          kind: "unlabeled",
          index: path[3],
          translation: vector(n) as ViconVector3,
          finite: finite(n),
          unit: "native-unspecified",
          native,
        };
      } else if (
        path[1] === "vicon" &&
        path[2] === "2D" &&
        path.length === 4 &&
        path[3]
      ) {
        const n = numeric(native, /^,if*$/),
          count = n[0] as number;
        if (count < 0 || n.length !== 1 + count * 3)
          throw new ViconError("format");
        const centroids = [];
        for (let i = 0; i < count; i++) {
          const start = 1 + i * 3,
            values = n.slice(start, start + 3);
          centroids.push(
            Object.freeze({
              position: vector(values.slice(0, 2)) as readonly [number, number],
              radius: values[2] as number,
              finite: finite(values),
            }),
          );
        }
        record = {
          kind: "centroids",
          cameraId: path[3],
          centroids: Object.freeze(centroids),
          unit: "native-unspecified",
          native,
        };
      } else if (
        path[1] === "vicon" &&
        path[2] === "device" &&
        path.length === 6 &&
        path.slice(3).every(Boolean)
      ) {
        const n = numeric(native, /^,if*$/),
          count = n[0] as number;
        if (count < 0 || count !== n.length - 1) throw new ViconError("format");
        const samples = new Float32Array(count),
          mask = new Uint8Array(count);
        for (let i = 0; i < count; i++) {
          samples[i] = n[i + 1] as number;
          mask[i] = Number.isFinite(samples[i]) ? 1 : 0;
        }
        record = {
          kind: "device",
          device: path[3],
          output: path[4],
          component: path[5],
          samples,
          finite: mask,
          unit: "native-unspecified",
          native,
        };
      } else record = { kind: "unknown", native };
      records.push(Object.freeze(record));
    }
    if (!frame) throw new ViconError("format");
    return Object.freeze({
      ...decoded,
      frame,
      records: Object.freeze(records),
      completeness: "datagram-only",
    });
  } catch (e) {
    if (e instanceof OscError) throw new ViconError(e.code);
    throw e;
  }
}
