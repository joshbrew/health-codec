/** Independently implemented external ASTM-style laboratory boundary. Vendor profile/site conformance is separate. */
export declare class AstmError extends Error {
    readonly code: "input" | "format" | "checksum" | "sequence" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership";
    /** When native startup acquired a resource before failure,an own non-enumerable
     * cleanup receipt is retained. Absence does not confirm cleanup. Forced receipts
     * remain immutable if native operations settle later. */
    readonly closeResult?: import("./client.js").AstmCloseReport | import("./message-client.js").AstmMessageCloseReport;
    constructor(code: "input" | "format" | "checksum" | "sequence" | "capacity" | "busy" | "closed" | "aborted" | "deadline" | "transport" | "ownership");
}
export type AstmSequence = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export interface AstmFrame {
    readonly kind: "frame";
    readonly sequence: AstmSequence;
    readonly ending: "intermediate" | "final";
    /** Exact checked source bytes, including STX, checksum digits and CR/LF. */ readonly raw: Uint8Array;
    /** Exact source bytes between sequence and ETB/ETX. No charset mapping or record splitting. */ readonly text: Uint8Array;
    readonly checksum: number;
}
export type AstmControlName = "enquiry" | "acknowledgement" | "negative-acknowledgement" | "end-of-transmission";
export type AstmWireEvent = AstmFrame | {
    readonly kind: "control";
    readonly name: AstmControlName;
    readonly raw: Uint8Array;
} | {
    readonly kind: "invalid";
    readonly code: "format" | "checksum";
    readonly raw: Uint8Array;
};
export interface AstmDelimiters {
    readonly field: string;
    readonly repeat: string;
    readonly component: string;
    readonly escape: string;
}
export interface AstmRecord {
    /** Source record type, not uppercased. */ readonly type: string;
    /** Exact single-byte character mapping; no Windows-1252 or UTF-8 substitution. */ readonly text: string;
    /** Exact record bytes including terminating CR. */ readonly raw: Uint8Array;
    /** Index0 is field1 (record type); absent trailing fields differ from present empty fields. Escape sequences remain encoded. */ readonly fields: readonly string[];
    readonly delimiters: AstmDelimiters;
}
export interface AstmField {
    readonly raw: string | undefined;
    /** Two quotes signal deletion only at whole-field level. This reader performs no database mutation. */ readonly state: "absent" | "empty" | "delete" | "value";
    /** Split structural delimiters before any unescaping; unknown escapes stay encoded. */ readonly repetitions: readonly (readonly string[])[];
}
export interface AstmMessage {
    readonly records: readonly AstmRecord[];
    readonly delimiters: AstmDelimiters;
    /** Exact original H-through-L bytes, including null records and all CR delimiters. */ readonly raw: Uint8Array;
}
export interface AstmApplicationLimits {
    /** Default65536,max1MiB. */ readonly maxRecordBytes?: number;
    /** Default4MiB,max16MiB; wire bytes, not a claim about total JS heap size. */ readonly maxMessageBytes?: number;
    /** Includes null records; default8192,max65536. */ readonly maxRecords?: number;
    /** Default256,max4096, including trailing empty fields. */ readonly maxFields?: number;
}
export interface AstmLinkStats {
    readonly active: boolean;
    readonly expectedSequence: AstmSequence;
    readonly sessions: number;
    readonly released: number;
    readonly acceptedFrames: number;
    readonly duplicateFrames: number;
    readonly rejectedFrames: number;
}
export interface AstmReceiverAction {
    readonly kind: "grant" | "deny" | "accept" | "duplicate" | "reject" | "release" | "ignore";
    /** Suggested transport reply only. Caller owns persistence, write completion and protocol timing. */ readonly reply: Uint8Array | undefined;
    /** Only a newly accepted frame has payload. Retransmissions cannot duplicate application bytes. */ readonly frame?: AstmFrame;
}
