/** The byte snapshot is bounded and optional; no malformed record is silently changed into a device sample. */
export class WeartError extends Error {
  constructor(
    readonly code: "input" | "format" | "capacity" | "truncated" | "closed",
    readonly rawBytes?: Uint8Array,
  ) {
    super("WEART: " + code);
    this.name = "WeartError";
  }
}
