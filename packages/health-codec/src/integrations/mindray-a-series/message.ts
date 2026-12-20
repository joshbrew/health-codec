import {
  parseHl7V2,
  Hl7V2Error,
  type Hl7Message,
} from "../../clinical/hl7-v2.js";
import { PcdError, type PcdField } from "../ihe-pcd/types.js";
import {
  field,
  populated,
  coded,
  entity,
  composite,
  single,
  split,
  pcdPath,
  limit,
} from "../ihe-pcd/fields.js";
import { MindrayAseriesError as E } from "./types.js";
import type {
  MindrayAseriesObservationOptions,
  MindrayAseriesObservationFields,
} from "./observations-types.js";
export function mindrayAseriesParseOptions(
  input: MindrayAseriesObservationOptions,
) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new E("input");
  const descriptors = Object.getOwnPropertyDescriptors(input),
    keys = [
      "profile",
      "encoding",
      "maxMessageBytes",
      "maxSegments",
      "maxFieldsPerSegment",
      "maxFields",
      "maxSamples",
      "maxTotalSamples",
      "signal",
    ];
  if (
    Reflect.ownKeys(descriptors).some(
      (k) => typeof k !== "string" || !keys.includes(k),
    ) ||
    Object.values(descriptors).some((d) => !("value" in d))
  )
    throw new E("input");
  const o = Object.fromEntries(
    Object.entries(descriptors).map(([k, d]) => [k, d.value]),
  ) as unknown as MindrayAseriesObservationOptions;
  if (
    o.profile !== "a-series-dsp-03.03.00" ||
    (o.encoding !== undefined &&
      o.encoding !== "ascii" &&
      o.encoding !== "utf-8") ||
    (o.signal !== undefined && !(o.signal instanceof AbortSignal))
  )
    throw new E("input");
  return Object.freeze({
    ...o,
    maxMessageBytes: limit(o.maxMessageBytes, 1048576, 16777216, 16),
    maxSegments: limit(o.maxSegments, 4096, 16384),
    maxFieldsPerSegment: limit(o.maxFieldsPerSegment, 1024, 4096, 12),
    maxFields: limit(o.maxFields, 65536, 1048576, 12),
    maxSamples: limit(o.maxSamples, 65536, 262144),
    maxTotalSamples: limit(o.maxTotalSamples, 262144, 1048576),
  });
}
export function aSeriesError(error: unknown): never {
  if (error instanceof Hl7V2Error) throw new E(error.code);
  if (error instanceof PcdError)
    throw new E(
      error.code === "capacity" ||
        error.code === "input" ||
        error.code === "unsupported" ||
        error.code === "ambiguous"
        ? error.code
        : "format",
    );
  throw error;
}
/** Preparsed input is an explicitly trusted canonical HL7 result,not a second network decoder.
 * Validate resource/shape/encoding bounds and retain its original message/byte identity. Caller mutation does not trigger reparsing. */
function checkedMessage(
  message: Hl7Message,
  options: MindrayAseriesObservationOptions,
): Hl7Message {
  if (
    !message ||
    !Object.isFrozen(message) ||
    !(message.raw instanceof Uint8Array) ||
    !(message.raw.buffer instanceof ArrayBuffer) ||
    typeof message.text !== "string" ||
    !Array.isArray(message.segments) ||
    !Object.isFrozen(message.segments) ||
    !message.header ||
    !Object.isFrozen(message.header) ||
    !message.delimiters ||
    !Object.isFrozen(message.delimiters)
  )
    throw new E("input");
  if (
    message.raw.length > options.maxMessageBytes! ||
    message.segments.length > options.maxSegments! ||
    message.text.length > message.raw.length
  )
    throw new E("capacity");
  if (message.encoding !== (options.encoding ?? "ascii"))
    throw new E("unsupported");
  let fields = 0;
  for (const segment of message.segments) {
    if (
      !Object.isFrozen(segment) ||
      !Array.isArray(segment.fields) ||
      !Object.isFrozen(segment.fields) ||
      segment.fields.some((f:unknown) => typeof f !== "string")
    )
      throw new E("input");
    fields += segment.fields.length;
    if (
      segment.fields.length > options.maxFieldsPerSegment! ||
      fields > options.maxFields! ||
      segment.fields.some((f:string) => f.length > options.maxMessageBytes!)
    )
      throw new E("capacity");
  }
  if (message.segments[0]?.name !== "MSH") throw new E("format");
  return message;
}
export function aSeriesMessage(
  input: Uint8Array | import("../../clinical/hl7-v2.js").Hl7Message,
  options: MindrayAseriesObservationOptions,
  kind: "observations" | "alerts",
): Hl7Message {
  const message =
      input instanceof Uint8Array
        ? parseHl7V2(input, options)
        : checkedMessage(input, options),
    d = message.delimiters,
    msh = message.segments[0];
  if (
    d.field !== "|" ||
    d.component !== "^" ||
    d.repetition !== "~" ||
    d.escape !== "\\" ||
    d.subcomponent !== "&" ||
    message.header.version !== "2.6" ||
    message.header.messageType !==
      (kind === "observations" ? "ORU^R01^ORU_R01" : "ORU^R40^ORU_R40")
  )
    throw new E("unsupported");
  const profiles = split(msh.fields[20] ?? "", d.repetition, d.escape).map(
    (p) => split(p, d.component, d.escape),
  );
  if (
    !profiles.some(
      (p) =>
        p[0] ===
          (kind === "observations" ? "IHE_PCD_001" : "IHE_PCD_ACM_001") &&
        p[2] ===
          (kind === "observations"
            ? "1.3.6.1.4.1.19376.1.6.1.1.1"
            : "1.3.6.1.4.1.19376.1.6.1.4.1") &&
        p[3] === "ISO",
    )
  )
    throw new E("unsupported");
  return message;
}
/** One canonical lossless20field OBX projection,shared across R01 and R40;callers choose value cardinality. */
export function aSeriesObx<V>(
  message: Hl7Message,
  segmentIndex: number,
  observationIndex: number,
  orderIndex: number,
  startTime: PcdField<string>,
  parseValue: (raw: string, kind: string) => V,
): MindrayAseriesObservationFields & { readonly value: PcdField<V> } {
  const s = message.segments[segmentIndex],
    d = message.delimiters,
    f = (n: number) => field(s.fields[n - 1]),
    fc = (n: number) => field(s.fields[n - 1], (v) => coded(v, d)),
    rawPath = populated(f(4));
  if (rawPath === undefined) throw new E("format");
  const path = pcdPath(rawPath),
    valueType = f(2),
    identifier = fc(3),
    resultStatus = f(11),
    value = field(s.fields[4], (raw) =>
      parseValue(raw, populated(valueType) ?? ""),
    );
  if (identifier.presence !== "value") throw new E("format");
  const abnormalFlags = field(s.fields[7], (v) =>
      split(v, d.repetition, d.escape),
    ),
    flags = populated(abnormalFlags) ?? [],
    time = f(14),
    useOwn = time.presence !== "empty" && time.presence !== "absent";
  return Object.freeze({
    index: observationIndex,
    segmentIndex,
    orderIndex,
    setId: f(1),
    valueType,
    identifier,
    path,
    value,
    units: fc(6),
    referenceRange: f(7),
    abnormalFlags,
    probability: f(9),
    natureOfAbnormalTest: field(s.fields[9], (v) =>
      split(v, d.repetition, d.escape),
    ),
    resultStatus,
    effectiveReferenceDate: f(12),
    accessChecks: f(13),
    observationTime: time,
    producer: fc(15),
    responsibleObserver: field(s.fields[15], (v) => composite(single(v, d), d)),
    methods: field(s.fields[16], (v) =>
      Object.freeze(split(v, d.repetition, d.escape).map((v) => coded(v, d))),
    ),
    equipment: field(s.fields[17], (v) => entity(v, d)),
    analysisTime: f(19),
    sites: field(s.fields[19], (v) =>
      Object.freeze(split(v, d.repetition, d.escape).map((v) => coded(v, d))),
    ),
    effectiveTime: Object.freeze({
      field: useOwn ? time : startTime,
      source: useOwn ? "obx" : startTime.presence === "value" ? "obr" : "none",
    }),
    quality: Object.freeze({
      invalid: flags.includes("INV") || populated(resultStatus) === "X",
      demo: flags.includes("DEMO"),
      standardInvalidTuple:
        valueType.presence === "empty" &&
        value.presence === "empty" &&
        flags.includes("INV") &&
        populated(resultStatus) === "X",
    }),
  });
}
