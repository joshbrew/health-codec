import {
  NatNetError,
  natNetProfile,
  type NatNetDecodeOptions,
  type NatNetPacket,
  type NatNetData,
  type NatNetVector3,
  type NatNetQuaternion,
  type NatNetRigidBody,
  type NatNetMarker,
  type NatNetAnalog,
  type NatNetRigidDescription,
  type NatNetDescription,
} from "./types.js";
export function natNetBound(n: number, min: number, max: number) {
  if (!Number.isSafeInteger(n) || n < min || n > max)
    throw new NatNetError("input");
  return n;
}
/** Original bounded little-endian4.2 parser. Exact count/size scopes,one owned byte snapshot,no SDK or version heuristic. */
export function decodeNatNetDatagram(
  input: Uint8Array,
  options: NatNetDecodeOptions,
): NatNetPacket {
  if (options.profile !== natNetProfile) throw new NatNetError("input");
  const maxBytes = natNetBound(options.maxDatagramBytes ?? 65507, 32, 65507),
    maxItems = natNetBound(options.maxItems ?? 4096, 1, 32768),
    maxString = natNetBound(options.maxStringBytes ?? 4096, 1, 65507);
  if (!(input instanceof Uint8Array) || !(input.buffer instanceof ArrayBuffer))
    throw new NatNetError("input");
  if (input.length > maxBytes) throw new NatNetError("capacity");
  if (input.length < 4) throw new NatNetError("format");
  const raw = new Uint8Array(input),
    view = new DataView(raw.buffer),
    messageId = view.getUint16(0, true),
    payloadBytes = view.getUint16(2, true);
  if (payloadBytes !== raw.length - 4) throw new NatNetError("format");
  let at = 4,
    end = raw.length,
    items = 0;
  const ensure = (n: number) => {
      if (n < 0 || at + n > end) throw new NatNetError("format");
    },
    budget = (n: number) => {
      if (n < 0) throw new NatNetError("format");
      items += n;
      if (items > maxItems) throw new NatNetError("capacity");
      return n;
    };
  const i32 = () => {
      ensure(4);
      const n = view.getInt32(at, true);
      at += 4;
      return n;
    },
    u32 = () => {
      ensure(4);
      const n = view.getUint32(at, true);
      at += 4;
      return n;
    },
    i16 = () => {
      ensure(2);
      const n = view.getInt16(at, true);
      at += 2;
      return n;
    },
    f32 = () => {
      ensure(4);
      const n = view.getFloat32(at, true);
      at += 4;
      return n;
    },
    f64 = () => {
      ensure(8);
      const n = view.getFloat64(at, true);
      at += 8;
      return n;
    },
    u64 = () => {
      ensure(8);
      const n = view.getBigUint64(at, true);
      at += 8;
      return n;
    };
  const count = () => budget(i32()),
    array = <T>(n: number, read: () => T): readonly T[] => {
      const a: T[] = [];
      for (let i = 0; i < n; i++) a.push(read());
      return Object.freeze(a);
    },
    v3 = () => Object.freeze([f32(), f32(), f32()]) as NatNetVector3,
    q4 = () => Object.freeze([f32(), f32(), f32(), f32()]) as NatNetQuaternion;
  const string = () => {
    budget(1);
    const start = at;
    while (at < end && raw[at]) {
      if (at - start >= maxString) throw new NatNetError("capacity");
      at++;
    }
    if (at === end) throw new NatNetError("format");
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(
        raw.subarray(start, at),
      );
    } catch {
      throw new NatNetError("format");
    }
    at++;
    return text;
  };
  const scope = <T>(length: number, read: () => T): T => {
    ensure(length);
    const outer = end;
    end = at + length;
    try {
      const value = read();
      if (at !== end) throw new NatNetError("format");
      return value;
    } finally {
      end = outer;
    }
  };
  const section = <T>(read: () => T): readonly T[] => {
    const n = count(),
      length = i32();
    return scope(length, () => array(n, read));
  };
  const finite = (...a: readonly (readonly number[])[]) =>
    a.every((v) => v.every(Number.isFinite));
  const rigid = (): NatNetRigidBody => {
    const id = i32(),
      position = v3(),
      orientation = q4(),
      meanError = f32(),
      params = i16();
    return Object.freeze({
      id,
      position,
      orientation,
      meanError,
      params,
      trackingValid: !!(params & 1),
      finite: finite(position, orientation, [meanError]),
    });
  };
  const marker = (): NatNetMarker => {
    const id = i32(),
      position = v3(),
      size = f32(),
      params = i16(),
      residual = f32();
    return Object.freeze({
      id,
      position,
      size,
      params,
      residual,
      finite: finite(position, [size, residual]),
    });
  };
  const analog = (): NatNetAnalog => {
    const id = i32(),
      channels = array(count(), () => {
        const n = count();
        ensure(n * 4);
        const samples = new Float32Array(n),
          mask = new Uint8Array(n);
        for (let i = 0; i < n; i++) {
          samples[i] = f32();
          mask[i] = Number.isFinite(samples[i]) ? 1 : 0;
        }
        return { samples, finite: mask };
      });
    return Object.freeze({
      id,
      channels: Object.freeze(
        channels.map((c, index) => Object.freeze({ ...c, index })),
      ),
    });
  };
  const bodyDescription = (): NatNetRigidDescription => {
    const name = string(),
      id = i32(),
      parentId = i32(),
      offset = v3(),
      orientationOffset = q4(),
      n = count(),
      positions = array(n, v3),
      labels = array(n, i32),
      names = array(n, string);
    return Object.freeze({
      name,
      id,
      parentId,
      offset,
      orientationOffset,
      markers: Object.freeze(
        positions.map((position, i) =>
          Object.freeze({ position, requiredLabel: labels[i], name: names[i] }),
        ),
      ),
    });
  };
  const description = (): NatNetDescription => {
    const type = i32(),
      length = i32(),
      start = at;
    let value: NatNetDescription;
    return scope(length, () => {
      const bytes = raw.subarray(start, end);
      switch (type) {
        case 0:
          value = {
            type,
            kind: "marker-set",
            name: string(),
            markerNames: array(count(), string),
            raw: bytes,
          };
          break;
        case 1:
          value = {
            type,
            kind: "rigid-body",
            body: bodyDescription(),
            raw: bytes,
          };
          break;
        case 2: {
          const name = string(),
            id = i32(),
            rigidBodies = array(count(), bodyDescription);
          value = { type, kind: "skeleton", name, id, rigidBodies, raw: bytes };
          break;
        }
        case 3: {
          const id = i32(),
            serial = string(),
            width = f32(),
            length = f32(),
            origin = v3(),
            calibration = array(12, () => array(12, f32)),
            corners = array(4, v3),
            plateType = i32(),
            channelDataType = i32(),
            channelNames = array(count(), string);
          value = {
            type,
            kind: "force-plate",
            id,
            serial,
            width,
            length,
            origin,
            calibration,
            corners,
            plateType,
            channelDataType,
            channelNames,
            raw: bytes,
          };
          break;
        }
        case 4: {
          const id = i32(),
            name = string(),
            serial = string(),
            deviceType = i32(),
            channelDataType = i32(),
            channelNames = array(count(), string);
          value = {
            type,
            kind: "device",
            id,
            name,
            serial,
            deviceType,
            channelDataType,
            channelNames,
            raw: bytes,
          };
          break;
        }
        case 5:
          value = {
            type,
            kind: "camera",
            name: string(),
            position: v3(),
            orientation: q4(),
            raw: bytes,
          };
          break;
        case 6: {
          const name = string(),
            assetType = i32(),
            id = i32(),
            rigidBodies = array(count(), bodyDescription),
            markers = array(count(), () =>
              Object.freeze({
                name: string(),
                id: i32(),
                position: v3(),
                size: f32(),
                params: i16(),
              }),
            );
          value = {
            type,
            kind: "asset",
            name,
            assetType,
            id,
            rigidBodies,
            markers,
            raw: bytes,
          };
          break;
        }
        default:
          value = { type, kind: "unknown", raw: bytes };
          at = end;
      }
      return Object.freeze(value);
    });
  };
  let data: NatNetData;
  if (messageId === 7) {
    if (payloadBytes >= 6 && view.getInt16(raw.length - 6, true) & 4) {
      if (view.getInt32(raw.length - 4, true) !== 0)
        throw new NatNetError("format");
      data = {
        kind: "bitstream-change",
        params: view.getInt16(raw.length - 6, true),
      };
      at = end;
    } else {
      const frameNumber = i32(),
        markerSets = section(() =>
          Object.freeze({ name: string(), positions: array(count(), v3) }),
        ),
        otherMarkers = section(v3),
        rigidBodies = section(rigid),
        skeletons = section(() =>
          Object.freeze({ id: i32(), rigidBodies: array(count(), rigid) }),
        ),
        assets = section(() =>
          Object.freeze({
            id: i32(),
            rigidBodies: array(count(), rigid),
            markers: array(count(), marker),
          }),
        ),
        labeledMarkers = section(marker),
        forcePlates = section(analog),
        devices = section(analog);
      const timecode = u32(),
        timecodeSubframe = u32(),
        timestamp = f64(),
        cameraMidExposureTicks = u64(),
        cameraDataReceivedTicks = u64(),
        transmitTicks = u64(),
        precisionSeconds = u32(),
        precisionFraction = u32(),
        params = i16();
      if (i32() !== 0) throw new NatNetError("format");
      data = {
        kind: "frame",
        frameNumber,
        markerSets,
        otherMarkers,
        rigidBodies,
        skeletons,
        assets,
        labeledMarkers,
        forcePlates,
        devices,
        timecode,
        timecodeSubframe,
        timestamp,
        cameraMidExposureTicks,
        cameraDataReceivedTicks,
        transmitTicks,
        precisionSeconds,
        precisionFraction,
        params,
        recording: !!(params & 1),
        trackedModelsChanged: !!(params & 2),
        completeness: "single-packet",
      };
    }
  } else if (messageId === 5)
    data = {
      kind: "model-definitions",
      descriptions: array(count(), description),
    };
  else if (messageId === 1) {
    ensure(264);
    const stop = raw.subarray(at, at + 256).indexOf(0);
    if (stop < 0) throw new NatNetError("format");
    if (stop > maxString) throw new NatNetError("capacity");
    budget(1);
    let application: string;
    try {
      application = new TextDecoder("utf-8", {
        fatal: true,
        ignoreBOM: true,
      }).decode(raw.subarray(at, at + stop));
    } catch {
      throw new NatNetError("format");
    }
    at += 256;
    const version = () => {
      const v = Object.freeze([...raw.subarray(at, at + 4)]) as readonly [
        number,
        number,
        number,
        number,
      ];
      at += 4;
      return v;
    };
    const applicationVersion = version(),
      natNetVersion = version();
    let connection;
    if (at < end) {
      ensure(15);
      const highResClockFrequency = u64(),
        dataPort = view.getUint16(at, true);
      at += 2;
      const flag = raw[at++];
      if (flag !== 0 && flag !== 1) throw new NatNetError("format");
      const multicastAddress = version();
      connection = Object.freeze({
        highResClockFrequency,
        dataPort,
        isMulticast: !!flag,
        multicastAddress,
      });
    }
    const extra = raw.subarray(at, end);
    at = end;
    data = {
      kind: "server-info",
      application,
      applicationVersion,
      natNetVersion,
      connection,
      extra,
    };
  } else if (messageId === 3 && payloadBytes === 4)
    data = { kind: "response-code", value: i32() };
  else if (messageId === 3 || messageId === 8)
    data = {
      kind: messageId === 3 ? "response-text" : "message",
      text: string(),
    };
  else {
    data = { kind: "unknown", payload: raw.subarray(at, end) };
    at = end;
  }
  if (at !== end) throw new NatNetError("format");
  return Object.freeze({
    messageId,
    payloadBytes,
    data: Object.freeze(data),
    raw,
  });
}
