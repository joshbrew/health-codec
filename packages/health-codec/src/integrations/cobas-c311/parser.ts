import {
  AstmError,
  type AstmMessage,
  type AstmApplicationLimits,
} from "../astm/types.js";
import { astmField, parseAstmMessage } from "../astm/application.js";
import { cobasC311Fields } from "./field-map.js";
import type {
  CobasC311Message,
  CobasC311Record,
  CobasC311RecordKind,
  CobasC311ResultFields,
} from "./models.js";

/** Internal analyzer-to-host projection. Unknown records are scope barriers, never evidence for patient identity. */
export function projectCobasC311Message(
  original: AstmMessage,
): CobasC311Message {
  const records: CobasC311Record[] = [];
  let patient: number | null = null,
    order: number | null = null,
    result: number | null = null;
  for (let index = 0; index < original.records.length; index++) {
    const record = original.records[index];
    let kind: CobasC311RecordKind = "unknown",
      parentRecordIndex: number | null = null;
    switch (record.type) {
      case "H": {
        kind = "header";
        patient = order = result = null;
        const type = astmField(record, 11).repetitions[0]?.[0];
        // These are host-to-analyzer operations, not analyzer reports.
        if (type === "TSDWN" || type === "RSREQ") throw new AstmError("format");
        break;
      }
      case "P":
        kind = "patient";
        parentRecordIndex = 0;
        patient = index;
        order = result = null;
        break;
      case "O": {
        if (patient === null) throw new AstmError("format");
        // Do not accept a host order/cancellation under the upload field meanings.
        const action = astmField(record, 12).raw,
          report = astmField(record, 26).raw;
        if (action === "A" || action === "C" || report === "O")
          throw new AstmError("format");
        kind = "order";
        parentRecordIndex = patient;
        order = index;
        result = null;
        break;
      }
      case "R":
        if (order === null) throw new AstmError("format");
        kind = "result";
        parentRecordIndex = order;
        result = index;
        break;
      case "C": {
        const type = astmField(record, 5).raw;
        if (type === "G" && order !== null && result === null) {
          kind = "order-comment";
          parentRecordIndex = order;
        } else if (type === "I" && result !== null) {
          kind = "result-comment";
          parentRecordIndex = result;
        } else {
          kind = "comment-unknown";
          patient = order = result = null;
        }
        break;
      }
      case "Q":
        kind = "query";
        parentRecordIndex = 0;
        patient = order = result = null;
        break;
      case "M": {
        const subtype = astmField(record, 3).raw;
        kind =
          subtype === "PCR"
            ? "photometric-calibration"
            : subtype === "ICR"
              ? "ise-calibration"
              : subtype === "ABS"
                ? "absorbance"
                : "manufacturer-unknown";
        // Detailed M tables define header scope, including ABS. Message syntax places ABS
        // after R/C; adjacency alone is insufficient evidence to assign it to an assay.
        parentRecordIndex = kind === "manufacturer-unknown" ? null : 0;
        patient = order = result = null;
        break;
      }
      case "L":
        kind = "termination";
        parentRecordIndex = 0;
        break;
      default:
        if (record.type !== "") patient = order = result = null;
    }
    const native = Object.fromEntries(
      Object.entries(cobasC311Fields[kind]).map(([name, position]) => [
        name,
        astmField(record, position),
      ]),
    );
    records.push({
      kind,
      native,
      record,
      parentRecordIndex,
    } as CobasC311Record);
  }
  return { profile: "cobas-c311-new-mode-v1.3", records, original };
}

/** Read-only c311 New Mode v1.3 application bytes (H through L), not a serial capture.
 * Preserves all fields, spaces, unknown records and bytes. No lossy escape expansion,
 * number/date/unit conversion, result filtering, order execution or patient binding.
 */
export function parseCobasC311Message(
  input: Uint8Array,
  options: AstmApplicationLimits = {},
): CobasC311Message {
  return projectCobasC311Message(parseAstmMessage(input, options));
}

export interface CobasC311Result {
  readonly recordIndex: number;
  readonly patientRecordIndex: number;
  readonly orderRecordIndex: number;
  /** Outgoing O12 only. Unknown/repeated/empty values stay uninterpreted; no rack-based guessing. */
  readonly sampleKind: "patient" | "quality-control" | "uninterpreted";
  /** Native F=initial,C=rerun. Not the generic ASTM corrected/final vocabulary. */
  readonly run: "initial" | "rerun" | "uninterpreted";
  readonly native: CobasC311ResultFields;
  readonly commentRecordIndices: readonly number[];
  /** Source strings from R3's fourth component. Order test IDs use another layout.
   * No escape expansion, zero trimming, numeric conversion, assay catalog or clinical meaning. */
  readonly test: {
    readonly applicationCode: string | undefined;
    readonly dilution: string | undefined;
    readonly preDilution: string | undefined;
    readonly extraTokens: readonly string[];
    readonly extraComponents: readonly string[];
  };
}
/** Select every result, including QC, reruns, blank/overflow and qualitative values, from one report.
 * Rejects repeated R3 IDs instead of arbitrarily choosing a test; native records remain readable.
 */
export function cobasC311Results(
  message: CobasC311Message,
): readonly CobasC311Result[] {
  const comments = new Map<number, number[]>();
  message.records.forEach((record, index) => {
    if (record.kind === "result-comment" && record.parentRecordIndex !== null) {
      const indices = comments.get(record.parentRecordIndex) ?? [];
      indices.push(index);
      comments.set(record.parentRecordIndex, indices);
    }
  });
  return message.records.flatMap((record, recordIndex) => {
    if (record.kind !== "result") return [];
    const orderRecordIndex = record.parentRecordIndex,
      order =
        orderRecordIndex === null
          ? undefined
          : message.records[orderRecordIndex];
    if (
      !order ||
      order.kind !== "order" ||
      order.parentRecordIndex === null ||
      message.records[order.parentRecordIndex]?.kind !== "patient"
    )
      throw new AstmError("format");
    if (record.native.testId.repetitions.length > 1)
      throw new AstmError("format");
    const parts = record.native.testId.repetitions[0] ?? [],
      tokens = parts[3]?.split("/") ?? [],
      action = order.native.actionCode.raw,
      status = record.native.status.raw;
    return [
      {
        recordIndex,
        orderRecordIndex: orderRecordIndex!,
        patientRecordIndex: order.parentRecordIndex,
        sampleKind:
          action === "N"
            ? "patient"
            : action === "Q"
              ? "quality-control"
              : "uninterpreted",
        run:
          status === "F"
            ? "initial"
            : status === "C"
              ? "rerun"
              : "uninterpreted",
        native: record.native,
        commentRecordIndices: comments.get(recordIndex) ?? [],
        test: {
          applicationCode: tokens[0],
          dilution: tokens[1],
          preDilution: tokens[2],
          extraTokens: tokens.slice(3),
          extraComponents: parts.slice(4),
        },
      } satisfies CobasC311Result,
    ];
  });
}
