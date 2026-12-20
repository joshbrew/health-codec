import {
  IntellivueError as E,
  type IntellivueNumeric,
  type IntellivueWave,
  type IntellivueAttribute,
  type IntellivueAttributeValue,
} from "./types.js";
import { Cursor, absolute, object } from "./binary.js";
import {
  decodeIntellivueFloat,
  decodeIntellivueMeasurementState,
} from "./values.js";
import { metadataAttribute } from "./metadata.js";
function numeric(c: Cursor): IntellivueNumeric {
  const start = c.at,
    physioId = c.u16(),
    state = decodeIntellivueMeasurementState(c.u16()),
    unitCode = c.u16(),
    value = decodeIntellivueFloat(c.u32());
  return Object.freeze({
    physioId,
    state,
    unitCode,
    value,
    raw: c.bytes.subarray(start, c.at),
  });
}
function wave(c: Cursor): IntellivueWave {
  const start = c.at,
    physioId = c.u16(),
    state = decodeIntellivueMeasurementState(c.u16()),
    samples = c.take(c.u16());
  return Object.freeze({
    physioId,
    state,
    samples,
    raw: c.bytes.subarray(start, c.at),
  });
}
export function attribute(c: Cursor): IntellivueAttribute {
  const start = c.at,
    id = c.u16(),
    length = c.u16(),
    v = c.child(length),
    valueBytes = c.bytes.subarray(v.at, v.end);
  let decoded: IntellivueAttributeValue;
  switch (id) {
    case 2384:
      decoded = { kind: "numeric", value: numeric(v) };
      break;
    case 2379:
      decoded = { kind: "numeric-compound", values: v.list(10, numeric) };
      break;
    case 2414:
      decoded = { kind: "wave", value: wave(v) };
      break;
    case 2407:
      decoded = { kind: "wave-compound", values: v.list(6, wave) };
      break;
    case 2413:
      decoded = {
        kind: "sample-array-spec",
        arraySize: v.u16(),
        sampleSizeBits: v.u8(),
        significantBits: v.u8(),
        flags: v.u16(),
      };
      break;
    case 2415:
      decoded = {
        kind: "scale-range",
        lowerAbsolute: decodeIntellivueFloat(v.u32()),
        upperAbsolute: decodeIntellivueFloat(v.u32()),
        lowerScaled: v.u16(),
        upperScaled: v.u16(),
      };
      break;
    case 2445:
    case 2447:
    case 2449:
      decoded = { kind: "relative-time", ticks125us: v.u32() };
      break;
    case 2439:
    case 2448:
    case 0x0958:
      decoded = { kind: "absolute-time", value: absolute(v) };
      break;
    case 2454:
      decoded = { kind: "unit-code", code: v.u16() };
      break;
    case 2351:
    case 0x0986:
      decoded = { kind: "type", partition: v.u16(), code: v.u16() };
      break;
    default:
      decoded = metadataAttribute(id, v) ?? { kind: "opaque" };
      if (decoded.kind === "opaque") v.take(length);
  }
  v.done();
  return Object.freeze({
    ...decoded,
    id,
    length,
    raw: c.bytes.subarray(start, c.at),
    valueBytes,
  });
}
