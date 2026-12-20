import {
  IntellivueError as E,
  type IntellivueDecodeOptions,
  type IntellivuePoll,
  type IntellivueCommand,
  type IntellivueDataExportFrame,
} from "./types.js";
import { fields, integer, Cursor, absolute, object } from "./binary.js";
import { attribute } from "./attributes.js";
const decodedFrames = new WeakMap<object, number>();
function trustedFrame<T extends IntellivueDataExportFrame>(
  value: T,
  items: number,
): T {
  const result = Object.freeze(value);
  decodedFrames.set(result, items);
  return result;
}
/** Internal provenance/header fence. Re-decode serialized frames through the public codec before tracking. */
export function assertDecodedIntellivueFrame(
  input: unknown,
  limits?: { contextId: number; maxPacketBytes: number; maxItems: number },
): asserts input is IntellivueDataExportFrame {
  if (!input || typeof input !== "object" || !decodedFrames.has(input))
    throw new E("format");
  const f = input as IntellivueDataExportFrame,
    b = f.raw;
  if (
    limits &&
    (f.contextId !== limits.contextId ||
      b.length > limits.maxPacketBytes ||
      decodedFrames.get(f)! > limits.maxItems)
  )
    throw new E("format");
  if (
    b.length !== f.roLength + 8 ||
    b[0] !== 225 ||
    b[1] !== 0 ||
    b[2] * 256 + b[3] !== f.contextId ||
    b[4] * 256 + b[5] !== f.roType ||
    b[6] * 256 + b[7] !== f.roLength
  )
    throw new E("format");
  if (
    f.kind === "invoke" ||
    f.kind === "result" ||
    f.kind === "linked-result"
  ) {
    const at = f.kind === "linked-result" ? 10 : 8;
    if (
      b[at] * 256 + b[at + 1] !== f.invokeId ||
      b[at + 2] * 256 + b[at + 3] !== f.commandType ||
      b[at + 4] * 256 + b[at + 5] !== f.commandLength
    )
      throw new E("format");
    if (
      f.kind === "linked-result" &&
      (b[8] !== f.linked.state || b[9] !== f.linked.count)
    )
      throw new E("format");
  }
  if (
    f.kind === "error" &&
    (b[8] * 256 + b[9] !== f.invokeId ||
      b[10] * 256 + b[11] !== f.errorCode ||
      b[12] * 256 + b[13] !== f.errorLength)
  )
    throw new E("format");
}
const attrs = (c: Cursor) => c.list(4, attribute);
function poll(c: Cursor, extended: boolean): IntellivuePoll {
  const start = c.at,
    pollNumber = c.u16(),
    sequenceNumber = extended ? c.u16() : null,
    relativeTicks125us = c.u32(),
    absoluteTime = absolute(c),
    polledObjectType = Object.freeze({ partition: c.u16(), code: c.u16() }),
    polledAttributeGroup = c.u16();
  const contexts = c.list(6, (p) => {
    const contextId = p.u16(),
      observations = p.list(6, (q) =>
        Object.freeze({ handle: q.u16(), attributes: attrs(q) }),
      );
    return Object.freeze({ contextId, observations });
  });
  return Object.freeze({
    kind: extended ? "extended" : "single",
    pollNumber,
    sequenceNumber,
    relativeTicks125us,
    absoluteTime,
    polledObjectType,
    polledAttributeGroup,
    contexts,
    raw: c.bytes.subarray(start, c.at),
  });
}
function command(c: Cursor, code: number, result: boolean): IntellivueCommand {
  if (code === 7) {
    const managed = object(c),
      scope = result ? null : c.u32(),
      actionType = c.u16(),
      payloadCursor = c.child(c.u16()),
      payload = c.bytes.subarray(payloadCursor.at, payloadCursor.end);
    let decoded: IntellivuePoll | null = null;
    if (result && (actionType === 3094 || actionType === 61755))
      decoded = poll(payloadCursor, actionType === 61755);
    else payloadCursor.take(payloadCursor.end - payloadCursor.at);
    payloadCursor.done();
    return Object.freeze({
      kind: "action",
      object: managed,
      scope,
      actionType,
      payload,
      poll: decoded,
    });
  }
  if (code === 0 || code === 1) {
    const managed = object(c),
      relativeTicks125us = c.u32(),
      eventType = c.u16(),
      payload = c.take(c.u16());
    return Object.freeze({
      kind: "event",
      object: managed,
      relativeTicks125us,
      eventType,
      payload,
    });
  }
  if (result && (code === 3 || code === 5))
    return Object.freeze({
      kind: code === 3 ? "get-result" : "set-result",
      object: object(c),
      attributes: attrs(c),
    });
  return Object.freeze({ kind: "opaque", payload: c.take(c.end - c.at) });
}
/** Exactly one already-deframed data-export APDU. Pure passive parser:does not open
 * sockets,associate,poll,acknowledge,assemble linked transactions or modify monitors.
 * Raw bytes are copied once;all child bytes share that owned allocation. */
export function decodeIntellivueDataExport(
  input: Uint8Array,
  options: IntellivueDecodeOptions,
): IntellivueDataExportFrame {
  const o = fields(options, [
    "profile",
    "contextId",
    "maxPacketBytes",
    "maxItems",
  ]);
  if (o.profile !== "philips-data-export-2015-08") throw new E("input");
  const context = integer(o.contextId, 0, 65535),
    max = integer(o.maxPacketBytes ?? 1380, 8, 65507),
    items = integer(o.maxItems ?? 1024, 1, 16384);
  if (
    !(input instanceof Uint8Array) ||
    !(input.buffer instanceof ArrayBuffer) ||
    input.buffer.byteLength > 1048576
  )
    throw new E("input");
  if (input.length > max) throw new E("capacity");
  const raw = new Uint8Array(input),
    c = new Cursor(raw, 0, raw.length, { remaining: items });
  if (c.u16() !== 0xe100) throw new E("format");
  const contextId = c.u16();
  if (contextId !== context) throw new E("format");
  const roType = c.u16(),
    roLength = c.u16(),
    bodyCursor = c.child(roLength);
  c.done();
  const body = raw.subarray(bodyCursor.at, bodyCursor.end),
    base = {
      profile: "philips-data-export-2015-08" as const,
      sessionId: 0xe100 as const,
      contextId,
      roType,
      roLength,
      raw,
      body,
    };
  if (roType === 3) {
    const invokeId = bodyCursor.u16(),
      errorCode = bodyCursor.u16(),
      errorLength = bodyCursor.u16(),
      errorBytes = bodyCursor.take(errorLength);
    bodyCursor.done();
    return trustedFrame(
      {
        ...base,
        kind: "error",
        invokeId,
        errorCode,
        errorLength,
        errorBytes,
      },
      items - c.budget.remaining,
    );
  }
  if (roType === 1 || roType === 2 || roType === 5) {
    const linked =
        roType === 5
          ? Object.freeze({ state: bodyCursor.u8(), count: bodyCursor.u8() })
          : null,
      invokeId = bodyCursor.u16(),
      commandType = bodyCursor.u16(),
      commandLength = bodyCursor.u16(),
      cmd = bodyCursor.child(commandLength);
    bodyCursor.done();
    const decoded = command(cmd, commandType, roType !== 1);
    cmd.done();
    const shared = {
      ...base,
      invokeId,
      commandType,
      commandLength,
      command: decoded,
    };
    return linked
      ? trustedFrame(
          { ...shared, kind: "linked-result", linked },
          items - c.budget.remaining,
        )
      : trustedFrame(
          { ...shared, kind: roType === 1 ? "invoke" : "result" },
          items - c.budget.remaining,
        );
  }
  return trustedFrame(
    { ...base, kind: "unknown-operation" },
    items - c.budget.remaining,
  );
}
