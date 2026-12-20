import {
  OpenLifuError as E,
  type OpenLifuComponent,
  type OpenLifuObservation,
  type OpenLifuPacket,
  type OpenLifuTrigger,
} from "./types.js";
const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const ascii = (b: Uint8Array): string | undefined =>
  b.every((v) => v < 128) ? String.fromCharCode(...b) : undefined;
/** Decode selected device-to-host observations for an explicitly selected component.
 * Raw packet bytes always accompany the view. Known malformed payloads return a
 * malformed view without losing bytes;unknown/request/unsolicited packets stay opaque.
 * Values remain unrounded,register flags stay native and no device command is sent. */
export function decodeOpenLifuObservation<C extends OpenLifuComponent>(
  packet: OpenLifuPacket,
  options: { readonly component: C },
): OpenLifuObservation<C> {
  if (
    !options ||
    !["console", "transmitter"].includes(options.component) ||
    !packet ||
    !(packet.payload instanceof Uint8Array) ||
    !(packet.payload.buffer instanceof ArrayBuffer) ||
    packet.payload.length !== packet.dataLength ||
    !Number.isInteger(packet.packetType) ||
    packet.packetType < 0 ||
    packet.packetType > 255
  )
    throw new E("input");
  const component = options.component,
    base = { component, packet },
    d = packet.payload,
    v = new DataView(d.buffer, d.byteOffset, d.byteLength),
    cmd = packet.command;
  const result = (value: object) =>
      ({ ...base, ...value }) as OpenLifuObservation<C>,
    bad = (expected: string) => result({ kind: "malformed", expected });
  if (packet.packetType === 0xef)
    return result({ kind: "device-error", code: packet.reserved });
  if (packet.packetType === 0xe0 || packet.packetType === 0xe1)
    return result({
      kind: "acknowledgment",
      positive: packet.packetType === 0xe0,
    });
  if (packet.packetType !== 0xe3)
    return result({ kind: "opaque", reason: "packet-type" });
  if (cmd === 2) {
    if (d.length === 3)
      return result({
        kind: "version",
        encoding: "triplet",
        triplet: [d[0], d[1], d[2]],
      });
    if (!d.length) return result({ kind: "version", encoding: "empty" });
    try {
      return result({
        kind: "version",
        encoding: "text",
        text: utf8.decode(d),
      });
    } catch {
      return result({ kind: "version", encoding: "invalid-utf8" });
    }
  }
  if (cmd === 5)
    return d.length < 12
      ? bad("at least12 HWID bytes")
      : result({
          kind: "hardware-id",
          bytes: d.subarray(0, 12),
          extra: d.subarray(12),
        });
  if (
    (component === "transmitter" && (cmd === 6 || cmd === 7)) ||
    (component === "console" && (cmd === 0x37 || cmd === 0x38))
  ) {
    if (d.length < 4 || (component === "console" && d.length !== 4))
      return bad(
        component === "console"
          ? "exactly4float32 bytes"
          : "at least4float32 bytes",
      );
    return result({
      kind: "temperature",
      sensor:
        component === "console"
          ? cmd === 0x37
            ? "primary"
            : "secondary"
          : cmd === 6
            ? "core"
            : "ambient",
      value: v.getFloat32(0, true),
      bits: v.getUint32(0, true),
      unit: "degC",
      extra: d.subarray(4),
    });
  }
  if (component === "transmitter") {
    if (cmd === 0x14) {
      let text: string, native: unknown;
      try {
        text = utf8.decode(d);
        native = JSON.parse(text);
      } catch {
        return bad("nonempty UTF8 trigger JSON object");
      }
      if (!native || typeof native !== "object" || Array.isArray(native))
        return bad("trigger JSON object");
      const o = native as Record<string, unknown>;
      for (const key of [
        "TriggerFrequencyHz",
        "TriggerPulseCount",
        "TriggerPulseWidthUsec",
        "TriggerPulseTrainInterval",
        "TriggerPulseTrainCount",
        "TriggerMode",
        "ProfileIndex",
        "TrainCount",
      ])
        if (Object.hasOwn(o, key) && typeof o[key] !== "number")
          return bad("numeric trigger field " + key);
      if (
        Object.hasOwn(o, "ProfileIncrement") &&
        typeof o.ProfileIncrement !== "number" &&
        typeof o.ProfileIncrement !== "boolean"
      )
        return bad("numeric/boolean ProfileIncrement");
      if (
        Object.hasOwn(o, "TriggerStatus") &&
        typeof o.TriggerStatus !== "number" &&
        typeof o.TriggerStatus !== "string"
      )
        return bad("numeric/string TriggerStatus");
      return result({
        kind: "trigger",
        native: native as OpenLifuTrigger,
        text,
      });
    }
    const kind =
      cmd === 0x1a || cmd === 0x2c
        ? "module-count"
        : cmd === 0x1b
          ? "module-mode"
          : cmd === 0x1e
            ? "delay-profile"
            : cmd === 0x29
              ? "pattern-profile"
              : undefined;
    if (kind)
      return d.length < 1
        ? bad("at least1native integer byte")
        : result({ kind, value: d[0], extra: d.subarray(1) });
    if (cmd === 0x55)
      return d.length < 6
        ? bad("at least6preset capacity bytes")
        : result({
            kind: "preset-capacity",
            slots: d[0],
            free: d[1],
            slotSize: v.getUint16(2, true),
            blobMax: v.getUint16(4, true),
            extra: d.subarray(6),
          });
    if (cmd === 0x50) {
      if (d.length < 17 || d.length < 17 + d[16])
        return bad("17-byte preset header and declared ID bytes");
      const idBytes = d.subarray(17, 17 + d[16]);
      let pos = 17 + d[16],
        trainCounts: number[] | undefined,
        thermal:
          | Readonly<{
              startRaw: number;
              shutoffRaw: number;
              countsPerDegC: 10;
            }>
          | undefined,
        modules: number | undefined;
      if (pos < d.length) {
        const n = d[pos++];
        if (pos + 4 * n > d.length)
          return bad("complete declared train-count array");
        trainCounts = [];
        for (let i = 0; i < n; i++)
          trainCounts.push(v.getUint32(pos + 4 * i, true));
        pos += 4 * n;
        if (pos < d.length) {
          if (pos + 4 > d.length) return bad("complete optional thermal pair");
          thermal = {
            startRaw: v.getInt16(pos, true),
            shutoffRaw: v.getInt16(pos + 2, true),
            countsPerDegC: 10,
          };
          pos += 4;
          if (pos + 2 <= d.length) {
            modules = d[pos + 1];
            // Keep the two-byte module extension in extra,including its unknown leading byte.
          }
        }
      }
      return result({
        kind: "transmitter-preset",
        count: d[0],
        index: d[1],
        chipCount: d[2],
        profileCount: d[3],
        settingsCrc: v.getUint32(4, true),
        registersCrc: v.getUint32(8, true),
        bakedRegistersCrc: v.getUint32(12, true),
        idBytes,
        idText: ascii(idBytes),
        trainCounts,
        thermal,
        modules,
        extra: d.subarray(pos),
      });
    }
  } else {
    if (cmd === 0x32)
      return d.length !== 4
        ? bad("exactly4voltage float32 bytes")
        : result({
            kind: "voltage",
            value: v.getFloat32(0, true),
            bits: v.getUint32(0, true),
            unit: "V",
          });
    if (cmd === 0x3a)
      return d.length < 1
        ? bad("at least1fan duty byte")
        : result({ kind: "fan", dutyPercent: d[0], extra: d.subarray(1) });
    if (cmd === 0x3d || cmd === 0x3e)
      return result({
        kind: "rail-state",
        rail: cmd === 0x3d ? "hv" : "12v",
        nativeFlag: packet.reserved,
        state:
          packet.reserved === 0
            ? "off"
            : packet.reserved === 1
              ? "on"
              : "unknown",
      });
    if (cmd === 0x3c)
      return result({ kind: "led-state", value: packet.reserved });
    if (cmd === 0x40) {
      if (d.length !== 80) return bad("exactly80VMON bytes");
      return result({
        kind: "voltage-monitor",
        channels: Array.from({ length: 8 }, (_, channel) => ({
          channel,
          rawAdc: v.getUint16(channel * 2, true),
          voltage: v.getFloat32(16 + channel * 4, true),
          voltageBits: v.getUint32(16 + channel * 4, true),
          convertedVoltage: v.getFloat32(48 + channel * 4, true),
          convertedVoltageBits: v.getUint32(48 + channel * 4, true),
        })),
      });
    }
    if (cmd === 0x44) {
      if (!d.length) return result({ kind: "console-preset", entry: null });
      if (d.length < 28 || d.length < 28 + d[27])
        return bad("28-byte console preset header and declared ID bytes");
      const idBytes = d.subarray(28, 28 + d[27]);
      return result({
        kind: "console-preset",
        entry: {
          count: d[0],
          index: d[1],
          selectedRaw: d[2],
          selectedIndex: d[2] === 255 ? null : d[2],
          settingsCrc: v.getUint32(3, true),
          voltage: v.getFloat32(7, true),
          sensitivity: v.getFloat32(11, true),
          appliedVoltage: v.getFloat32(15, true),
          minVoltage: v.getFloat32(19, true),
          maxVoltage: v.getFloat32(23, true),
          idBytes,
          idText: ascii(idBytes),
          extra: d.subarray(28 + d[27]),
        },
      });
    }
  }
  return result({ kind: "opaque", reason: "command" });
}
