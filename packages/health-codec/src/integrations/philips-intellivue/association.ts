import { Cursor, fields, integer } from "./binary.js";
import { IntellivueError as E } from "./types.js";
import {
  join,
  hex,
  u32,
  li,
  asnLength,
  readLi,
  readAsnLength,
  ava,
  attributeList,
  boundedPacket,
} from "./control-binary.js";
import type {
  IntellivueAssociationRequestOptions,
  IntellivueAssociationDecodeOptions,
  IntellivueAssociationFrame,
  IntellivueAssociationAttribute,
  IntellivueAssociationUserInfo,
  IntellivueNumericPeriod,
  IntellivueNegotiatedAssociation,
} from "./association-types.js";
import { registerIntellivueNegotiation } from "./commands.js";
const sessionData = hex("05 08 13 01 00 16 01 02 80 00 14 02 00 02");
// Fixed context2 ACSE/session/presentation protocol building blocks,guide332.
const presentation = hex(
  "31 80 a0 80 80 01 01 00 00 a2 80 a0 03 00 00 01 a4 80 30 80 02 01 01 06 04 52 01 00 01 30 80 06 02 51 01 00 00 00 00 30 80 02 01 02 06 0c 2a 86 48 ce 14 02 01 00 00 00 01 01 30 80 06 0c 2a 86 48 ce 14 02 01 00 00 00 02 01 00 00 00 00 00 00 61 80 30 80 02 01 01 a0 80 60 80 a1 80 06 0c 2a 86 48 ce 14 02 01 00 00 00 03 01 00 00 be 80 28 80 06 0c 2a 86 48 ce 14 02 01 00 00 00 01 01 02 01 02 81",
);
const periodBits: Readonly<Record<IntellivueNumericPeriod, number>> =
  Object.freeze({
    realtime: 0x80000000,
    "12s": 0x40000000,
    "60s": 0x20000000,
    "300s": 0x10000000,
  });
const frames = new WeakSet<object>();
function offer(input: IntellivueAssociationRequestOptions) {
  const o = fields(input, [
    "profile",
    "minPollPeriodTicks125us",
    "receiveMtu",
    "transmitMtu",
    "extension",
  ]);
  if (o.profile !== "philips-data-export-2015-08") throw new E("input");
  const minPollPeriodTicks125us = integer(
      o.minPollPeriodTicks125us,
      1,
      0xffffffff,
    ),
    receiveMtu = integer(o.receiveMtu, 300, 1364),
    transmitMtu = integer(o.transmitMtu, 300, 1364);
  let extension:
    | undefined
    | {
        numericPeriod: IntellivueNumericPeriod;
        waveforms: boolean;
        enumerations: boolean;
        dynamicModalities: boolean;
      };
  let bits = 0;
  if (o.extension !== undefined) {
    const e = fields(o.extension, [
      "numericPeriod",
      "waveforms",
      "enumerations",
      "dynamicModalities",
    ]);
    if (
      typeof e.numericPeriod !== "string" ||
      !Object.hasOwn(periodBits, e.numericPeriod)
    )
      throw new E("input");
    for (const key of ["waveforms", "enumerations", "dynamicModalities"])
      if (e[key] !== undefined && typeof e[key] !== "boolean")
        throw new E("input");
    extension = {
      numericPeriod: e.numericPeriod as IntellivueNumericPeriod,
      waveforms: e.waveforms === true,
      enumerations: e.enumerations === true,
      dynamicModalities: e.dynamicModalities === true,
    };
    bits =
      (periodBits[extension.numericPeriod] |
        (extension.waveforms ? 0x08000000 : 0) |
        (extension.enumerations ? 0x04000000 : 0) |
        (extension.dynamicModalities ? 0x01000000 : 0)) >>>
      0;
  }
  return { minPollPeriodTicks125us, receiveMtu, transmitMtu, extension, bits };
}
/** Prepare the documented read-only polling profile;no numeric priority-list grant or Set command is requested. Context2 is fixed by these building blocks. */
export function encodeIntellivueAssociationRequest(
  input: IntellivueAssociationRequestOptions,
): Uint8Array {
  const o = offer(input),
    packages = o.extension
      ? attributeList(ava(0xf001, join(u32(o.bits), attributeList())))
      : attributeList();
  const support = join(
    u32(0x80000000),
    u32(o.minPollPeriodTicks125us),
    u32(o.receiveMtu),
    u32(o.transmitMtu),
    u32(0xffffffff),
    u32(0x60000000),
    packages,
  );
  const info = join(
    u32(0x80000000),
    u32(0x40000000),
    u32(0),
    u32(0x80000000),
    u32(0x20000000),
    attributeList(),
    attributeList(ava(1, support)),
  );
  const tail = join(
      presentation,
      asnLength(info.length),
      info,
      new Uint8Array(16),
    ),
    body = join(sessionData, Uint8Array.of(0xc1), li(tail.length), tail);
  return join(Uint8Array.of(0x0d), li(body.length), body);
}
type AttributeValue<T = IntellivueAssociationAttribute> =
  T extends IntellivueAssociationAttribute
    ? Omit<T, "id" | "raw" | "valueBytes">
    : never;
function attributes(
  c: Cursor,
  role: "profiles" | "packages" | "opaque",
): readonly IntellivueAssociationAttribute[] {
  return c.list(4, (p) => {
    const start = p.at,
      id = p.u16(),
      v = p.child(p.u16()),
      valueBytes = p.bytes.subarray(v.at, v.end);
    let data: AttributeValue = { kind: "opaque" };
    if (role === "profiles" && id === 1) {
      const revision = v.u32(),
        minPollPeriodTicks125us = v.u32(),
        receiveMtu = v.u32(),
        transmitMtu = v.u32(),
        maximumTransmitBandwidth = v.u32(),
        options = v.u32(),
        packages = attributes(v, "packages");
      data = {
        kind: "poll-profile",
        revision,
        minPollPeriodTicks125us,
        receiveMtu,
        transmitMtu,
        maximumTransmitBandwidth,
        options,
        packages,
      };
    } else if (role === "packages" && id === 0xf001) {
      data = {
        kind: "poll-extension",
        options: v.u32(),
        attributes: attributes(v, "opaque"),
      };
    } else v.take(v.end - v.at);
    v.done();
    return Object.freeze({
      ...data,
      id,
      raw: p.bytes.subarray(start, p.at),
      valueBytes,
    }) as IntellivueAssociationAttribute;
  });
}
function userInfo(c: Cursor): IntellivueAssociationUserInfo {
  const raw = c.bytes.subarray(c.at, c.end),
    protocolVersion = c.u32(),
    nomenclatureVersion = c.u32(),
    functionalUnits = c.u32(),
    systemType = c.u32(),
    startupMode = c.u32(),
    options = attributes(c, "opaque"),
    profiles = attributes(c, "profiles");
  c.done();
  return Object.freeze({
    protocolVersion,
    nomenclatureVersion,
    functionalUnits,
    systemType,
    startupMode,
    options,
    profiles,
    raw,
  });
}
/** One session-control datagram. The accepted-response user-data markers follow guide73;other presentation bytes remain native raw data,not a general ACSE decoder. */
export function decodeIntellivueAssociation(
  input: Uint8Array,
  options: IntellivueAssociationDecodeOptions,
): IntellivueAssociationFrame {
  const o = fields(options, ["profile", "maxPacketBytes", "maxItems"]);
  if (o.profile !== "philips-data-export-2015-08") throw new E("input");
  const raw = boundedPacket(input, o.maxPacketBytes ?? 1380),
    c = new Cursor(raw, 0, raw.length, {
      remaining: integer(o.maxItems ?? 1024, 1, 16384),
    }),
    spduType = c.u8(),
    length = readLi(c),
    bodyCursor = c.child(length);
  c.done();
  const body = raw.subarray(bodyCursor.at, bodyCursor.end),
    base = {
      profile: "philips-data-export-2015-08" as const,
      spduType,
      raw,
      body,
    };
  if (spduType === 0x0e) {
    // One bounded scan,one parse. Reject ambiguous end-fitting markers rather than repeatedly parsing candidate suffixes.
    const candidates: Cursor[] = [];
    for (let i = bodyCursor.at; i < raw.length - 16; i++) {
      if (
        raw[i] !== 0xbe ||
        raw[i + 1] !== 0x80 ||
        raw[i + 2] !== 0x28 ||
        raw[i + 3] !== 0x80
      )
        continue;
      const at =
        raw[i + 4] === 0x81
          ? i + 5
          : raw[i + 4] === 2 &&
              raw[i + 5] === 1 &&
              raw[i + 6] === 2 &&
              raw[i + 7] === 0x81
            ? i + 8
            : undefined;
      if (at === undefined) continue;
      const p = new Cursor(raw, at, raw.length, c.budget);
      let n: number;
      try {
        n = readAsnLength(p);
      } catch {
        continue;
      }
      if (p.at + n + 16 !== raw.length) continue;
      if (raw.subarray(p.at + n).some((v) => v !== 0)) throw new E("format");
      candidates.push(p.child(n));
      if (candidates.length > 1) throw new E("format");
    }
    if (candidates.length !== 1) throw new E("format");
    const f = Object.freeze({
      ...base,
      kind: "accepted" as const,
      userInfo: userInfo(candidates[0]),
    });
    frames.add(f);
    return f;
  }
  const kind =
    spduType === 0x0c
      ? "refused"
      : spduType === 9
        ? "release-request"
        : spduType === 10
          ? "release-response"
          : spduType === 25
            ? "abort"
            : "unknown";
  const f = Object.freeze({ ...base, kind });
  frames.add(f);
  return f;
}
/** Validate the actual accepted offer. Missing extensions are reported as null,never treated as requested/granted features. Does not establish an association or authenticate the sender. */
export function negotiateIntellivueAssociation(
  request: IntellivueAssociationRequestOptions,
  response: IntellivueAssociationFrame,
): Readonly<IntellivueNegotiatedAssociation> {
  const o = offer(request);
  if (!frames.has(response) || response.kind !== "accepted")
    throw new E("format");
  const u = response.userInfo;
  if (
    u.protocolVersion !== 0x80000000 ||
    u.nomenclatureVersion !== 0x40000000 ||
    u.functionalUnits !== 0 ||
    u.systemType !== 0x00800000 ||
    u.options.length !== 0 ||
    u.profiles.length !== 1
  )
    throw new E("format");
  const p = u.profiles[0];
  if (
    p.kind !== "poll-profile" ||
    p.revision !== 0x80000000 ||
    p.minPollPeriodTicks125us < o.minPollPeriodTicks125us ||
    p.receiveMtu < 300 ||
    p.receiveMtu > o.receiveMtu ||
    p.transmitMtu < 300 ||
    p.transmitMtu > o.transmitMtu
  )
    throw new E("format");
  const ext = p.packages.filter((a) => a.kind === "poll-extension");
  if (ext.length > 1) throw new E("format");
  let extension: IntellivueNegotiatedAssociation["extension"] = null;
  if (ext.length) {
    const e = ext[0];
    if (
      e.kind !== "poll-extension" ||
      !o.extension ||
      e.attributes.length ||
      (e.options & ~o.bits) !== 0
    )
      throw new E("format");
    const periods = (
      Object.entries(periodBits) as [IntellivueNumericPeriod, number][]
    ).filter(([, v]) => (e.options & v) !== 0);
    if (periods.length !== 1 || periods[0][0] !== o.extension.numericPeriod)
      throw new E("format");
    extension = Object.freeze({
      numericPeriod: periods[0][0],
      waveforms: !!(e.options & 0x08000000),
      enumerations: !!(e.options & 0x04000000),
      dynamicModalities: !!(e.options & 0x01000000),
    });
  }
  const ms = p.minPollPeriodTicks125us / 8;
  const result = Object.freeze({
    contextId: 2 as const,
    minPollPeriodTicks125us: p.minPollPeriodTicks125us,
    receiveMtu: p.receiveMtu,
    transmitMtu: p.transmitMtu,
    associationTimeoutMs: ms > 43000 ? 130000 : Math.max(10000, ms * 3),
    extension,
    response,
  });
  registerIntellivueNegotiation(result);
  return result;
}
/** Prepare a fixed session-control message;no I/O,implicit retries or monitor settings changes. */
export function encodeIntellivueAssociationControl(
  kind: "release-request" | "release-response" | "abort",
): Uint8Array {
  if (kind === "release-request" || kind === "release-response")
    return join(
      Uint8Array.of(kind === "release-request" ? 9 : 10, 24),
      hex("c1 16 61 80 30 80 02 01 01 a0 80"),
      Uint8Array.of(kind === "release-request" ? 0x62 : 0x63),
      hex("80 80 01 00 00 00 00 00"),
      new Uint8Array(4),
    );
  if (kind === "abort")
    return hex(
      "19 2e 11 01 03 c1 29 a0 80 a0 80 30 80 02 01 01 06 02 51 01 00 00 00 00 61 80 30 80 02 01 01 a0 80 64 80 80 01 01 00 00 00 00 00 00 00 00 00 00",
    );
  throw new E("input");
}
