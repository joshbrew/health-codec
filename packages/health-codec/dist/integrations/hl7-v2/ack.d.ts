import { type Hl7Message, type Hl7Segment } from "./codec.js";
export type Hl7AckCondition = "AL" | "NE" | "ER" | "SU";
export type Hl7AckCode = "AA" | "AE" | "AR" | "CA" | "CE" | "CR";
export interface Hl7AckPolicy {
    readonly mode: "original" | "enhanced";
    readonly accept: Hl7AckCondition;
    readonly application: Hl7AckCondition;
}
/** Positive codes require an explicit host assertion after its actual processing/storage boundary. This is not a durable store or a verification of that assertion. */
export type Hl7AckDecision = {
    readonly code: "CA";
    readonly responsibility: "durably-accepted";
} | {
    readonly code: "AA";
    readonly responsibility: "application-accepted";
} | {
    readonly code: "CE" | "CR" | "AE" | "AR";
};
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
/** Table0155 rules. Both absent/empty/null selects original mode. In enhanced mode both conditions must be explicit; partial declarations are rejected rather than defaulted. */
export declare function hl7AckPolicy(message: Hl7Message): Hl7AckPolicy;
/** Whether a particular completed outcome requires a reply. A positive ACK must never be inferred from successful parsing or local socket writes. */
export declare function hl7AckRequired(message: Hl7Message, code: Hl7AckCode): boolean;
/** Build a minimal v2.5.1/v2.6 general ACK only when requested by the initiating policy. Copies reciprocal routing,processing ID,delimiters and charset; supplies new clock/control ID. No ERR dictionary,query response,commit storage or automatic send.
 * Generic application ACKs must be appropriate to the host's interface profile. Enhanced application responses may instead require a different application-specific message/later exchange.
 */
export declare function buildHl7Ack(original: Hl7Message, options: Hl7AckOptions): Hl7Message;
/** Read all MSA/ERR fields losslessly. Exactly one MSA and a general ACK message are required; native ERR dictionaries are deliberately not coerced. */
export declare function readHl7Ack(message: Hl7Message): Hl7Acknowledgement;
/** Exact native MSA-2 correlation plus reciprocal routing,processing/version and trigger checks. Does not prove sender identity,durability or deduplicate/replay messages. Returns negative ACKs too; inspect code/successful. */
export declare function matchHl7Ack(original: Hl7Message, message: Hl7Message): Hl7Acknowledgement;
