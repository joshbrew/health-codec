import {
  Hl7V2Error,
  hl7Field,
  parseHl7V2,
  encodeHl7Text,
  type Hl7Message,
  type Hl7Segment,
} from "./codec.js";

export type Hl7AckCondition = "AL" | "NE" | "ER" | "SU";
export type Hl7AckCode = "AA" | "AE" | "AR" | "CA" | "CE" | "CR";
export interface Hl7AckPolicy {
  readonly mode: "original" | "enhanced";
  readonly accept: Hl7AckCondition;
  readonly application: Hl7AckCondition;
}
/** Positive codes require an explicit host assertion after its actual processing/storage boundary. This is not a durable store or a verification of that assertion. */
export type Hl7AckDecision =
  | { readonly code: "CA"; readonly responsibility: "durably-accepted" }
  | { readonly code: "AA"; readonly responsibility: "application-accepted" }
  | { readonly code: "CE" | "CR" | "AE" | "AR" };
export interface Hl7AckOptions {
  readonly decision: Hl7AckDecision;
  /** Fresh ACK identifier,1–20 ASCII letters,digits,._:-; must differ from the initiating MSH-10. No automatic ID or duplicate detection. */
  readonly controlId: string;
  /** Host-supplied YYYYMMDDHHmmss[.ffff]+/-HHmm. Retained literally; never copied from the initiating acquisition clock. */
  readonly timestamp: string;
  /** Up to16 complete native ERR segment strings,without CR terminators. Per-site/version dictionaries remain host-owned; no interpolated error text is generated. */
  readonly errorSegments?: readonly string[];
}
export interface Hl7Acknowledgement {
  readonly code: Hl7AckCode;
  readonly stage: "accept" | "application";
  readonly successful: boolean;
  /** Native MSA-2,not the ACK message's own MSH-10. */ readonly controlId: string;
  readonly msa: Hl7Segment;
  readonly errors: readonly Hl7Segment[];
  readonly message: Hl7Message;
}
const codes: readonly string[] = ["AA", "AE", "AR", "CA", "CE", "CR"];
function condition(value: string): Hl7AckCondition | null {
  if (value === "" || value === '""') return null;
  if (!["AL", "NE", "ER", "SU"].includes(value))
    throw new Hl7V2Error("unsupported");
  return value as Hl7AckCondition;
}
/** Table0155 rules. Both absent/empty/null selects original mode. In enhanced mode both conditions must be explicit; partial declarations are rejected rather than defaulted. */
export function hl7AckPolicy(message: Hl7Message): Hl7AckPolicy {
  const accept = condition(message.header.acceptAckType),
    application = condition(message.header.applicationAckType);
  if (accept === null && application === null)
    return Object.freeze({ mode: "original", accept: "NE", application: "AL" });
  if (accept === null || application === null)
    throw new Hl7V2Error("unsupported");
  return Object.freeze({ mode: "enhanced", accept, application });
}
/** Whether a particular completed outcome requires a reply. A positive ACK must never be inferred from successful parsing or local socket writes. */
export function hl7AckRequired(message: Hl7Message, code: Hl7AckCode): boolean {
  if (!codes.includes(code)) throw new Hl7V2Error("input");
  const policy = hl7AckPolicy(message),
    stage = code.startsWith("C") ? "accept" : "application";
  if (stage === "accept" && policy.mode === "original")
    throw new Hl7V2Error("unsupported");
  const when = policy[stage],
    success = code === "AA" || code === "CA";
  return (
    when === "AL" || (when === "SU" && success) || (when === "ER" && !success)
  );
}
function ackType(message: Hl7Message) {
  return hl7Field(message, { segment: "MSH", field: 9, component: 1 }).raw;
}
/** Build a minimal v2.5.1/v2.6 general ACK only when requested by the initiating policy. Copies reciprocal routing,processing ID,delimiters and charset; supplies new clock/control ID. No ERR dictionary,query response,commit storage or automatic send.
 * Generic application ACKs must be appropriate to the host's interface profile. Enhanced application responses may instead require a different application-specific message/later exchange.
 */
export function buildHl7Ack(
  original: Hl7Message,
  options: Hl7AckOptions,
): Hl7Message {
  if (
    !["2.5.1", "2.6"].includes(original.header.version) ||
    ackType(original) === "ACK"
  )
    throw new Hl7V2Error("unsupported");
  const decision = options?.decision,
    code = decision?.code;
  if (
    !code ||
    !codes.includes(code) ||
    (code === "CA" &&
      (!("responsibility" in decision) ||
        decision.responsibility !== "durably-accepted")) ||
    (code === "AA" &&
      (!("responsibility" in decision) ||
        decision.responsibility !== "application-accepted"))
  )
    throw new Hl7V2Error("input");
  if (!hl7AckRequired(original, code)) throw new Hl7V2Error("unsupported");
  const { controlId, timestamp } = options;
  if (
    typeof controlId !== "string" ||
    !/^[A-Za-z0-9._:-]{1,20}$/.test(controlId) ||
    controlId === original.header.controlId ||
    typeof timestamp !== "string" ||
    !/^\d{14}(?:\.\d{1,4})?[+-](?:0\d|1[0-4])[0-5]\d$/.test(timestamp)
  )
    throw new Hl7V2Error("input");
  const d = original.delimiters,
    f = d.field,
    c = d.component,
    trigger = hl7Field(original, {
      segment: "MSH",
      field: 9,
      component: 2,
    }).raw;
  if (
    !trigger ||
    !/^[A-Z0-9]{3}$/.test(trigger) ||
    original.header.controlId.length > 20
  )
    throw new Hl7V2Error("unsupported");
  // Newly supplied identifiers/times cannot inject structure even with custom delimiters.
  if (
    [controlId, timestamp].some((v) =>
      [f, c, d.repetition, d.escape, d.subcomponent, d.truncation].some(
        (s) => s !== null && v.includes(s),
      ),
    )
  )
    throw new Hl7V2Error("input");
  const h = original.header,
    encoding = original.segments[0].fields[1];
  const errors = options.errorSegments ?? [];
  if (
    !Array.isArray(errors) ||
    errors.length > 16 ||
    errors.some(
      (s) =>
        typeof s !== "string" ||
        s.length > 8192 ||
        !s.startsWith(`ERR${f}`) ||
        /[\r\n]/.test(s),
    )
  )
    throw new Hl7V2Error("input");
  const text =
    [
      "MSH",
      encoding,
      h.receivingApplication,
      h.receivingFacility,
      h.sendingApplication,
      h.sendingFacility,
      timestamp,
      "",
      `ACK${c}${trigger}${c}ACK`,
      controlId,
      h.processingId,
      original.segments[0].fields[11],
      "",
      "",
      "",
      "",
      "",
      h.characterSet,
    ].join(f) +
    "\r" +
    ["MSA", code, h.controlId].join(f) +
    "\r" +
    errors.map((s) => s + "\r").join("");
  return parseAckOutput(text, original);
}
// Separate helper keeps generated bytes under the same parser/charset/ownership rules as inbound messages.
function parseAckOutput(text: string, original: Hl7Message): Hl7Message {
  return parseHl7V2(encodeHl7Text(text, original.encoding), {
    encoding: original.encoding,
  });
}
/** Read all MSA/ERR fields losslessly. Exactly one MSA and a general ACK message are required; native ERR dictionaries are deliberately not coerced. */
export function readHl7Ack(message: Hl7Message): Hl7Acknowledgement {
  const msa = message.segments.filter((s) => s.name === "MSA");
  if (
    ackType(message) !== "ACK" ||
    msa.length !== 1 ||
    !codes.includes(msa[0].fields[0]) ||
    !msa[0].fields[1] ||
    msa[0].fields[1] === '""'
  )
    throw new Hl7V2Error("format");
  const code = msa[0].fields[0] as Hl7AckCode;
  return Object.freeze({
    code,
    stage: code.startsWith("C") ? "accept" : "application",
    successful: code === "AA" || code === "CA",
    controlId: msa[0].fields[1],
    msa: msa[0],
    errors: Object.freeze(message.segments.filter((s) => s.name === "ERR")),
    message,
  });
}
/** Exact native MSA-2 correlation plus reciprocal routing,processing/version and trigger checks. Does not prove sender identity,durability or deduplicate/replay messages. Returns negative ACKs too; inspect code/successful. */
export function matchHl7Ack(
  original: Hl7Message,
  message: Hl7Message,
): Hl7Acknowledgement {
  const ack = readHl7Ack(message),
    a = message.header,
    o = original.header;
  if (
    ack.controlId !== o.controlId ||
    a.controlId === o.controlId ||
    a.version !== o.version ||
    a.processingId !== o.processingId ||
    a.sendingApplication !== o.receivingApplication ||
    a.sendingFacility !== o.receivingFacility ||
    a.receivingApplication !== o.sendingApplication ||
    a.receivingFacility !== o.sendingFacility ||
    hl7Field(message, { segment: "MSH", field: 9, component: 2 }).raw !==
      hl7Field(original, { segment: "MSH", field: 9, component: 2 }).raw
  )
    throw new Hl7V2Error("format");
  if (!hl7AckRequired(original, ack.code)) throw new Hl7V2Error("unsupported");
  return ack;
}
