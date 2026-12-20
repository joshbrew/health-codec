import {
  AstmError,
  type AstmApplicationLimits,
  type AstmMessage,
} from "../astm/types.js";
import { astmField, parseAstmMessage } from "../astm/application.js";
import { sysmexCs2500Fields } from "./field-map.js";
import {
  cs2500Profile,
  defaultCs2500Profile,
  type SysmexCs2500Profile,
  type SysmexCs2500DefaultProfile,
  type SysmexCs2500ProfileChoice,
} from "./profiles.js";
export type SysmexCs2500ParseOptions<
  Q extends SysmexCs2500Profile = SysmexCs2500DefaultProfile,
> = AstmApplicationLimits & SysmexCs2500ProfileChoice<Q>;
import type {
  SysmexCs2500Message,
  SysmexCs2500Record,
  SysmexCs2500RecordKind,
} from "./models.js";

/** Internal projection of a checked, complete H...L application message. The caller selects
 * analyzer-to-host direction and configures ISO-8859-1 text and trailing record CRs. */
export function projectSysmexCs2500Message<Q extends SysmexCs2500Profile>(
  original: AstmMessage,
  profile: Q,
): SysmexCs2500Message<Q> {
  const d = original.delimiters;
  if (
    d.field !== "|" ||
    d.repeat !== "\\" ||
    d.component !== "^" ||
    d.escape !== "&"
  )
    throw new AstmError("format");
  const header = original.records[0],
    sender = astmField(header, 5),
    version = astmField(header, 13);
  // This is a source label/version guard, not identity authentication or firmware detection.
  if (
    header.type !== "H" ||
    original.records.at(-1)?.type !== "L" ||
    sender.repetitions.length !== 1 ||
    sender.repetitions[0][0] !== "CS-2500" ||
    version.raw !== "E1394-97"
  )
    throw new AstmError("format");
  const records: SysmexCs2500Record<Q>[] = [];
  let patient: number | null = null,
    order: number | null = null,
    result: number | null = null;
  for (let index = 0; index < original.records.length; index++) {
    const record = original.records[index];
    let kind: SysmexCs2500RecordKind = "unknown",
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
        if (patient === null) throw new AstmError("format");
        // Incoming orders have a specimen in O3 and test parameters in O5. Never
        // silently read their values using analyzer-upload meanings.
        if (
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
        const annotation = astmField(record, 4),
          code = annotation.repetitions[0]?.[0];
        if (
          astmField(record, 3).raw === "I" &&
          astmField(record, 5).raw === "I" &&
          order !== null &&
          result !== null
        ) {
          if (code === "CAL") {
            kind = "calibration-comment";
            parentRecordIndex = result;
          }
          // LOT describes an assay group, not solely the immediately preceding assay.
          else if (code === "LOT") {
            kind = "reagent-lot-comment";
            parentRecordIndex = order;
          } else kind = "comment-unknown";
        } else kind = "comment-unknown";
        // Appendix E and p53 allow CAL followed by LOT, despite Table4's older
        // prohibition on consecutive comments. Do not reset a known CAL/LOT chain.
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
      Object.entries(sysmexCs2500Fields[kind]).map(([name, position]) => [
        name,
        astmField(record, position),
      ]),
    );
    records.push({
      kind,
      native,
      record,
      parentRecordIndex,
    } as SysmexCs2500Record<Q>);
  }
  return { profile, records, original };
}

/** Parse complete analyzer-to-host CS-2500 US3.01 E1394-97 H...L bytes, with a CR
 * after every record. US3.01 is the default;OUS3.02 requires its profile literal.
 * Not a raw frame/control log,CN/legacy95 profile or live port. No region autodetection.
 * Preserves original fields/bytes, unknown records, padding, masks, native civil times
 * and configured units. No ACKs, orders, downloads, number/date/unit conversion or
 * patient/account attribution. Use shared ASTM framing before this application parser. */
export function parseSysmexCs2500Message(
  input: Uint8Array,
  options?: SysmexCs2500ParseOptions<SysmexCs2500DefaultProfile>,
): SysmexCs2500Message;
export function parseSysmexCs2500Message<Q extends SysmexCs2500Profile>(
  input: Uint8Array,
  options: AstmApplicationLimits & { readonly profile: Q },
): SysmexCs2500Message<Q>;
export function parseSysmexCs2500Message(
  input: Uint8Array,
  options: SysmexCs2500ParseOptions<SysmexCs2500Profile> = {},
): SysmexCs2500Message<SysmexCs2500Profile> {
  if (!options || typeof options !== "object" || Array.isArray(options))
    throw new AstmError("input");
  const d = Object.getOwnPropertyDescriptor(options, "profile");
  if ((d && !("value" in d)) || (!d && "profile" in options))
    throw new AstmError("input");
  const profile = cs2500Profile(d?.value);
  const original = parseAstmMessage(input, options);
  if (original.raw.length !== input.byteLength) throw new AstmError("format");
  return projectSysmexCs2500Message(original, profile);
}
