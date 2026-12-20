import {
  AstmError,
  type AstmMessage,
  type AstmRecord,
  type AstmApplicationLimits,
} from "../astm/types.js";
import {
  parseAstmMessage,
  astmField,
  decodeAstmEscapes,
} from "../astm/application.js";
import { atellicaFields } from "./field-map.js";
import type {
  AtellicaMessage,
  AtellicaRecord,
  AtellicaRecordKind,
  AtellicaResult,
} from "./models.js";
function codes(record: AstmRecord, number: number) {
  return astmField(record, number).repetitions.map((c) =>
    decodeAstmEscapes(c[0] ?? "", record.delimiters, { oddHex: "last-nibble" }),
  );
}
function sampleKind(record: AstmRecord): AtellicaResult["sampleKind"] {
  const values = codes(record, 12),
    q = values.includes("Q"),
    c = values.includes("C");
  return q && c
    ? "ambiguous"
    : q
      ? "quality-control"
      : c
        ? "calibration"
        : "patient-or-unspecified";
}
/** Internal projection of an already checked H...L message. Field strings/bytes/unknown records stay untouched. */
export function projectAtellicaMessage(original: AstmMessage): AtellicaMessage {
  const records: AtellicaRecord[] = [];
  let patient: number | null = null,
    order: number | null = null,
    result: number | null = null,
    lastParent = 0;
  for (let index = 0; index < original.records.length; index++) {
    const record = original.records[index],
      type = record.type.toUpperCase();
    let kind: AtellicaRecordKind = "unknown",
      parentRecordIndex: number | null = lastParent;
    if (type === "H") {
      kind = "header";
      parentRecordIndex = null;
      patient = order = result = null;
      lastParent = index;
    } else if (type === "P") {
      kind = "patient";
      parentRecordIndex = 0;
      patient = index;
      order = result = null;
      lastParent = index;
    } else if (type === "O") {
      if (patient === null) throw new AstmError("format");
      kind = "order";
      parentRecordIndex = patient;
      order = index;
      result = null;
      lastParent = index;
    } else if (type === "R") {
      if (patient === null || order === null) throw new AstmError("format");
      kind = "result";
      parentRecordIndex = order;
      result = index;
      lastParent = index;
    } else if (type === "C") {
      kind = "comment";
      parentRecordIndex = lastParent;
    } else if (type === "Q") {
      kind = "query";
      parentRecordIndex = 0;
      patient = order = result = null;
      lastParent = index;
    } else if (type === "L") {
      kind = "termination";
      parentRecordIndex = 0;
    } else if (type === "M") {
      kind = "manufacturer-unknown";
      const parts = astmField(record, 3).repetitions[0];
      if (
        parts?.length === 4 &&
        parts[0] === "SHD" &&
        parts[1] === "CEN:NG" &&
        parts[2] === "V1"
      ) {
        if (parts[3] === "S") {
          kind = "manufacturer-assay";
          parentRecordIndex = 0;
          patient = order = result = null;
          lastParent = 0;
        } else if (parts[3] === "T") {
          kind = "manufacturer-diagnostic";
          parentRecordIndex = 0;
          patient = order = result = null;
          lastParent = 0;
        } else if (parts[3] === "O" && order !== null) {
          parentRecordIndex = order;
          const sample = sampleKind(original.records[order]);
          if (sample === "quality-control") kind = "manufacturer-order";
          else if (sample === "calibration") kind = "manufacturer-calibration";
        }
      }
    } else if (type !== "") {
      patient = order = result = null;
      lastParent = index;
      parentRecordIndex = null;
    }
    const native = Object.fromEntries(
      Object.entries(atellicaFields[kind]).map(([name, position]) => [
        name,
        astmField(record, position),
      ]),
    );
    records.push({ kind, native, record, parentRecordIndex } as AtellicaRecord);
  }
  return { profile: "atellica-lis-rev12", records, original };
}
/** Atellica Rev12 external application message, not a raw link capture. No writes, date/unit conversion, patient binding or result filtering. */
export function parseAtellicaMessage(
  input: Uint8Array,
  options: AstmApplicationLimits = {},
): AtellicaMessage {
  return projectAtellicaMessage(parseAstmMessage(input, options));
}
/** All result records with message-local structural scope. Preserves comparator/qualitative values, preliminary/corrected/retransmitted/QC/calibration data and comment indices. */
export function atellicaResults(
  message: AtellicaMessage,
): readonly AtellicaResult[] {
  const comments = new Map<number, number[]>();
  message.records.forEach((record, index) => {
    if (record.kind === "comment" && record.parentRecordIndex !== null) {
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
    const parts = record.native.testId.repetitions[0] ?? [];
    return [
      {
        recordIndex,
        orderRecordIndex: orderRecordIndex!,
        patientRecordIndex: order.parentRecordIndex,
        sampleKind: sampleKind(order.record),
        native: record.native,
        commentRecordIndices: comments.get(recordIndex) ?? [],
        test: {
          manufacturerCode: parts[3],
          dilutionProtocol: parts[4],
          dilutionCoefficient: parts[5],
          replicate: parts[6],
          aspect: parts[7],
          setId: parts[8],
        },
      },
    ];
  });
}
