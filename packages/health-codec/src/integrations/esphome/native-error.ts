export type EsphomeNativeCode =
  | "input"
  | "protocol"
  | "capacity"
  | "closed"
  | "deadline"
  | "transport"
  | "authentication"
  | "identity"
  | "unsupported";
/** Sanitized native protocol failure. No upstream payload,host address or key enters this message. */
export class EsphomeNativeError extends Error {
  constructor(readonly code: EsphomeNativeCode) {
    super("ESPHome native " + code);
    this.name = "EsphomeNativeError";
  }
}
