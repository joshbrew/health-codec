/** Explicit pinned unscanconverted SDK callback contracts;never inferred from a device name or byte length. */
export type IntersonRfFormat = "seemore-sdk1-rf" | "simpli-array-sdk2-rf";
export class IntersonRfError extends Error {
  /** Present on failed managed setup when cleanup has been checked;forced means unconfirmed. */
  declare readonly closeResult?: { readonly forced: boolean };
  /** Failed setup can confirm cleanup later;the original closeResult receipt remains unchanged. */
  declare readonly cleanupConfirmed?: boolean;
  constructor(
    readonly code:
      | "input"
      | "format"
      | "capacity"
      | "invalid-output"
      | "closed"
      | "busy"
      | "aborted"
      | "deadline"
      | "source-error"
      | "checksum"
      | "truncated"
      | "unsupported"
      | "transport",
  ) {
    super(`Interson RF ${code}`);
    this.name = "IntersonRfError";
  }
}
export interface IntersonRfOptions<
  F extends IntersonRfFormat = IntersonRfFormat,
> {
  /** Required native callback selection. SeeMore SDK1 has241 lines;Simpli Array SDK2 has127. Both have2048 signed16 samples/line. */ readonly format: F;
  /** Result buffer retention bound,default2MiB,max4MiB. Counts raw plus separate native-endian output if needed;not exact heap usage. */ readonly maxRetainedBytes?: number;
}
export interface IntersonRfBase {
  readonly kind: "rf";
  /** Native callback storage order,not reconstructed/display geometry. */ readonly order: "line-sample";
  readonly unit: "native-digital-counts";
  readonly samplesPerLine: 2048;
  /** Exact two's-complement values;no truncation,calibration,voltage conversion or filtering. */ readonly samples: Int16Array;
  /** Independent exact visible input snapshot;little-endian signed16 Windows callback bytes. */ readonly raw: Uint8Array;
  /** Raw backing bytes plus a separate decoded backing on a big-endian JS host. Caller input backing is not retained. */ readonly retainedBytes: number;
}
/** Source-specific discrimination retains literal dimensions in editor hints. No source timestamp/frame ID is synthesized. */
export type IntersonRfFrame = IntersonRfBase &
  (
    | {
        readonly format: "seemore-sdk1-rf";
        readonly lines: 241;
        readonly shape: readonly [241, 2048];
      }
    | {
        readonly format: "simpli-array-sdk2-rf";
        readonly lines: 127;
        readonly shape: readonly [127, 2048];
      }
  );
