import {
  AstmError,
  type AstmApplicationLimits,
  type AstmMessage,
} from "../astm/types.js";
import { astmField, parseAstmMessage } from "../astm/application.js";
import { sysmexCnFields } from "./field-map.js";
import type {
  SysmexCnMessage,
  SysmexCnModel,
  SysmexCnRecord,
  SysmexCnRecordKind,
} from "./models.js";
export type SysmexCnParseOptions<M extends SysmexCnModel = SysmexCnModel> =
  AstmApplicationLimits & {
    /** Required host-selected model;its header label must match. Does not detect9.03 firmware/region. */ readonly model: M;
  };
/** Internal projection of one checked report. No transport or CS-model runtime. */
export function projectSysmexCnMessage<M extends SysmexCnModel>(
  original: AstmMessage,
  model: M,
): SysmexCnMessage<M> {
  const d = original.delimiters,
    h = original.records[0],
    sender = astmField(h, 5);
  if (
    d.field !== "|" ||
    d.repeat !== "\\" ||
    d.component !== "^" ||
    d.escape !== "&" ||
    h.type !== "H" ||
    original.records.at(-1)?.type !== "L" ||
    sender.repetitions.length !== 1 ||
    sender.repetitions[0][0] !== model ||
    astmField(h, 13).raw !== "E1394-97"
  )
    throw new AstmError("format");
  const records: SysmexCnRecord[] = [];
  let patient: number | null = null,
    order: number | null = null,
    result: number | null = null;
  for (const [index, record] of original.records.entries()) {
    let kind: SysmexCnRecordKind = "unknown",
      parentRecordIndex: number | null = null;
    switch (record.type) {
      case "H":
        kind = "header";
        patient = order = result = null;
        break;
      case "P":
        kind = "patient";
        parentRecordIndex = 0;
        patient = index;
        order = result = null;
        break;
      case "Q":
        kind = "query";
        parentRecordIndex = 0;
        patient = order = result = null;
        break;
      case "O":
        if (
          patient === null ||
          !["absent", "empty"].includes(astmField(record, 3).state) ||
          !["absent", "empty"].includes(astmField(record, 5).state)
        )
          throw new AstmError("format");
        kind = "order";
        parentRecordIndex = patient;
        order = index;
        result = null;
        break;
      case "R":
        if (order === null) throw new AstmError("format");
        kind = "result";
        parentRecordIndex = order;
        result = index;
        break;
      case "C": {
        const text = astmField(record, 4),
          code = text.repetitions[0]?.[0];
        if (
          astmField(record, 3).raw === "I" &&
          astmField(record, 5).raw === "I" &&
          order !== null &&
          result !== null &&
          text.repetitions.every((p) => p[0] === code)
        ) {
          if (code === "CAL") {
            kind = "calibration-comment";
            parentRecordIndex = result;
          } else if (code === "LOT") {
            kind = "reagent-lot-comment";
            parentRecordIndex = order;
          } else if (code === "QC") {
            kind = "qc-comment";
            parentRecordIndex = order;
          } else kind = "comment-unknown";
        } else kind = "comment-unknown";
        // CN explicitly allows CAL->LOT->QC. Unknown comments are scope barriers.
        if (kind === "comment-unknown") patient = order = result = null;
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
      Object.entries(sysmexCnFields[kind]).map(([name, position]) => [
        name,
        astmField(record, position),
      ]),
    );
    records.push({ kind, native, record, parentRecordIndex } as SysmexCnRecord);
  }
  return { profile: "sysmex-cn-9.03-e1394-97", model, records, original };
}
/** Decode exactly one analyzer-to-host CN9.03 E1394-97 application report,with CR
 * after every record. The host must select model and configure ISO-8859-1 source text.
 * Header labels guard direction/model only;not firmware/region detection. Raw masks,
 * padding,unknown records,units and unzoned source times remain unedited. No ports,
 * ACKs,host orders,file/curve acquisition,clinical interpretation or implicit imports. */
export function parseSysmexCnMessage<M extends SysmexCnModel>(
  input: Uint8Array,
  options: SysmexCnParseOptions<M>,
): SysmexCnMessage<M> {
  if (!options || typeof options !== "object" || Array.isArray(options))
    throw new AstmError("input");
  const descriptor = Object.getOwnPropertyDescriptor(options, "model");
  if (
    !descriptor ||
    !("value" in descriptor) ||
    !["CN-3000", "CN-6000", "CN-3500", "CN-6500"].includes(descriptor.value)
  )
    throw new AstmError("input");
  const original = parseAstmMessage(input, options);
  if (original.raw.length !== input.byteLength) throw new AstmError("format");
  return projectSysmexCnMessage(original, descriptor.value);
}
