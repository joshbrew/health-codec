import { Cursor, fields, integer, object } from "./binary.js";
import { attribute } from "./attributes.js";
import { assertDecodedIntellivueFrame } from "./codec.js";
import {
  IntellivueError as E,
  type IntellivueAttribute,
  type IntellivueDataExportFrame,
  type IntellivueObject,
  type IntellivueDecodeOptions,
} from "./types.js";
import { join, u16, u32, attributeList, ava } from "./control-binary.js";
import type { IntellivueNegotiatedAssociation } from "./association-types.js";
const creates = new WeakSet<object>();
export interface IntellivueMdsCreate {
  readonly object: Readonly<IntellivueObject>;
  readonly attributes: readonly IntellivueAttribute[];
  readonly frame: Extract<IntellivueDataExportFrame, { kind: "invoke" }>;
}
/** Decode the confirmed MDS Create body from the canonical packet,retaining the complete native attributes and packet allocation. Not an acknowledgment or patient binding. */
export function decodeIntellivueMdsCreate(
  frame: IntellivueDataExportFrame,
  options: { readonly maxItems?: number } = {},
): Readonly<IntellivueMdsCreate> {
  const o = fields(options, ["maxItems"]),
    max = integer(o.maxItems ?? 1024, 1, 16384);
  assertDecodedIntellivueFrame(frame);
  if (
    frame.kind !== "invoke" ||
    frame.commandType !== 1 ||
    frame.command.kind !== "event" ||
    frame.command.eventType !== 3334
  )
    throw new E("format");
  const event = frame.command,
    c = new Cursor(event.payload, 0, event.payload.length, { remaining: max }),
    managed = object(c),
    attributes = c.list(4, attribute);
  c.done();
  if (
    managed.objectClass !== 33 ||
    managed.contextId !== 0 ||
    managed.handle !== 0 ||
    (["objectClass", "contextId", "handle"] as const).some(
      (k) => managed[k] !== event.object[k],
    )
  )
    throw new E("format");
  const result = Object.freeze({ object: managed, attributes, frame });
  creates.add(result);
  return result;
}
function selectedMds(mds: IntellivueMdsCreate) {
  if (!creates.has(mds)) throw new E("input");
  assertDecodedIntellivueFrame(mds.frame);
  return mds;
}
function apdu(
  contextId: number,
  roType: number,
  invokeId: number,
  commandType: number,
  payload: Uint8Array,
) {
  const body = join(
    u16(invokeId),
    u16(commandType),
    u16(payload.length),
    payload,
  );
  return join(u16(0xe100), u16(contextId), u16(roType), u16(body.length), body);
}
/** Acknowledge exactly one validated Create event. Invoke/object/event identifiers are mirrored;the host must explicitly supply its result time in native125us ticks. No write is performed. */
export function encodeIntellivueMdsCreateResult(
  mds: IntellivueMdsCreate,
  currentTimeTicks125us: number,
): Uint8Array {
  const m = selectedMds(mds),
    time = integer(currentTimeTicks125us, 0, 0xffffffff);
  return apdu(
    m.frame.contextId,
    2,
    m.frame.invokeId,
    1,
    join(
      u16(m.object.objectClass),
      u16(m.object.contextId),
      u16(m.object.handle),
      u32(time),
      u16(3334),
      u16(0),
    ),
  );
}
export type IntellivuePollObject =
  "numerics" | "waves" | "alerts" | "patient-demographics" | "mds";
const objectClasses: Readonly<Record<IntellivuePollObject, number>> =
  Object.freeze({
    numerics: 6,
    waves: 9,
    alerts: 54,
    "patient-demographics": 42,
    mds: 33,
  });
interface PollRequestBase {
  readonly profile: IntellivueDecodeOptions["profile"];
  readonly mds: IntellivueMdsCreate;
  readonly invokeId: number;
  readonly pollNumber: number;
  /** Explicit documented group code. No native attribute group is guessed from a common getter name. */
  readonly attributeGroup: number;
}
/** Kind/object-specific requirements appear in editor hints;the runtime also verifies accepted capabilities and canonical negotiation provenance. */
export type IntellivuePollRequestOptions = PollRequestBase &
  (
    | {
        readonly kind: "single";
        readonly objectType: Exclude<IntellivuePollObject, "waves">;
        readonly negotiated?: IntellivueNegotiatedAssociation;
        readonly activePeriodTicks125us?: never;
        readonly maximumObjects?: never;
      }
    | {
        readonly kind: "single";
        readonly objectType: "waves";
        readonly negotiated: IntellivueNegotiatedAssociation;
        readonly activePeriodTicks125us?: never;
        readonly maximumObjects?: never;
      }
    | {
        readonly kind: "extended";
        readonly objectType: "numerics" | "waves" | "alerts";
        /** Must be a result of negotiateIntellivueAssociation in this module runtime. */
        readonly negotiated: IntellivueNegotiatedAssociation;
        /** Native active period. Omission requests one extended result;no scheduler is created. */
        readonly activePeriodTicks125us?: number;
        /** Count limiting via0xf228;not a priority-list Set command. */
        readonly maximumObjects?: number;
      }
  );
// Set by the association module's validator;not exported from the public entry.
const negotiatedValues = new WeakSet<object>();
export function registerIntellivueNegotiation(value: object) {
  negotiatedValues.add(value);
}
/** Prepare only documented observation polling. No Set,priority-list modification,device configuration,automatic refresh,discovery or send. */
export function encodeIntellivuePollRequest(
  input: IntellivuePollRequestOptions,
): Uint8Array {
  const o = fields(input, [
    "profile",
    "mds",
    "invokeId",
    "pollNumber",
    "objectType",
    "attributeGroup",
    "kind",
    "negotiated",
    "activePeriodTicks125us",
    "maximumObjects",
  ]);
  if (
    o.profile !== "philips-data-export-2015-08" ||
    typeof o.objectType !== "string" ||
    !Object.hasOwn(objectClasses, o.objectType) ||
    (o.kind !== "single" && o.kind !== "extended")
  )
    throw new E("input");
  const m = selectedMds(o.mds as IntellivueMdsCreate),
    invoke = integer(o.invokeId, 0, 65535),
    number = integer(o.pollNumber, 0, 65535),
    group = integer(o.attributeGroup, 0, 65535),
    code = objectClasses[o.objectType as IntellivuePollObject];
  const negotiated = o.negotiated as
    IntellivueNegotiatedAssociation | undefined;
  if (
    negotiated &&
    (!negotiatedValues.has(negotiated) ||
      negotiated.contextId !== m.frame.contextId)
  )
    throw new E("input");
  if (o.kind === "extended") {
    if (
      !negotiated?.extension ||
      !["numerics", "waves", "alerts"].includes(o.objectType) ||
      (code === 9 && !negotiated.extension.waveforms)
    )
      throw new E("input");
  } else if (
    o.activePeriodTicks125us !== undefined ||
    o.maximumObjects !== undefined ||
    (code === 9 && !negotiated?.extension?.waveforms)
  )
    throw new E("input");
  const attrs: Uint8Array[] = [];
  if (o.activePeriodTicks125us !== undefined)
    attrs.push(
      ava(61758, u32(integer(o.activePeriodTicks125us, 1, 0xffffffff))),
    );
  if (o.maximumObjects !== undefined)
    attrs.push(ava(61992, u16(integer(o.maximumObjects, 1, 65535))));
  const poll = join(
    u16(number),
    u16(1),
    u16(code),
    u16(group),
    ...(o.kind === "extended" ? [attributeList(...attrs)] : []),
  );
  const command = join(
    u16(m.object.objectClass),
    u16(m.object.contextId),
    u16(m.object.handle),
    u32(0),
    u16(o.kind === "extended" ? 61755 : 3094),
    u16(poll.length),
    poll,
  );
  if (negotiated && command.length > negotiated.transmitMtu)
    throw new E("capacity");
  return apdu(m.frame.contextId, 1, invoke, 7, command);
}
