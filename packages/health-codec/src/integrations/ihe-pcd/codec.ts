import {
  parseHl7V2,
  type Hl7Message,
  type Hl7Segment,
  Hl7V2Error,
} from "../../clinical/hl7-v2.js";
import {
  PcdError,
  type PcdField,
  type PcdReport,
  type PcdObservation,
  type PcdOrder,
  type PcdPatientResult,
  type PcdParseOptions,
} from "./types.js";
import {
  fail,
  limit,
  field,
  populated,
  split,
  single,
  composite,
  coded,
  entity,
  patientIdentifier,
  pcdPath,
  codeIs,
} from "./fields.js";
import { pcdProfileOid } from "./attributes.js";
import { waveforms, isPcdAnnotation } from "./waveforms.js";
import { pcdParseOptions } from "./config.js";
import { observationValue } from "./values.js";
/** PCD-01/DEC10 projection from one complete ER7 body. Optional historical versions are explicit;unknown native segments/fields survive. */
export function parsePcdReport(
  input: Uint8Array | Hl7Message,
  inputOptions: PcdParseOptions = {},
): PcdReport {
  const options = pcdParseOptions(inputOptions);
  if (options.signal?.aborted) fail("aborted");
  const maxPatients = options.maxPatients!,
    maxOrders = options.maxOrders!,
    maxSamples = options.maxSamples!,
    maxTotal = options.maxTotalSamples!,
    versions: readonly string[] = options.allowedVersions!;
  let message: Hl7Message;
  try {
    if (input instanceof Uint8Array) message = parseHl7V2(input, options);
    else {
      message = input;
      const max = limit(options.maxMessageBytes, 1048576, 16777216, 16);
      if (
        !message ||
        !Object.isFrozen(message) ||
        !(message.raw instanceof Uint8Array) ||
        !(message.raw.buffer instanceof ArrayBuffer) ||
        typeof message.text !== "string" ||
        !Array.isArray(message.segments) ||
        !message.header ||
        !message.delimiters
      )
        fail("input");
      if (
        message.raw.length > max ||
        message.segments.length > limit(options.maxSegments, 4096, 16384)
      )
        fail("capacity");
      const per = limit(options.maxFieldsPerSegment, 1024, 4096, 12),
        total = limit(options.maxFields, 65536, 1048576, 12);
      let fields = 0;
      for (const segment of message.segments) {
        if (
          !Array.isArray(segment.fields) ||
          segment.fields.some((f) => typeof f !== "string")
        )
          fail("input");
        fields += segment.fields.length;
        if (segment.fields.length > per || fields > total) fail("capacity");
      }
      if (
        options.encoding !== undefined &&
        options.encoding !== message.encoding
      )
        fail("unsupported");
    }
  } catch (e) {
    if (e instanceof Hl7V2Error)
      throw new PcdError(
        e.code === "capacity"
          ? "capacity"
          : e.code === "unsupported"
            ? "unsupported"
            : e.code === "input"
              ? "input"
              : "format",
      );
    throw e;
  }
  const d = message.delimiters,
    components = (s: string) => split(s, d.component, d.escape),
    msh = message.segments[0];
  const type = components(message.header.messageType);
  if (
    type.length !== 3 ||
    type[0] !== "ORU" ||
    type[1] !== "R01" ||
    type[2] !== "ORU_R01" ||
    !versions.includes(components(message.header.version)[0])
  )
    fail("unsupported");
  const profiles =
    populated(
      field(msh.fields[20], (s) =>
        split(s, d.repetition, d.escape).map((s) => entity(s, d)),
      ),
    ) ?? [];
  const declared =
    profiles[0] &&
    populated(profiles[0].universalId) === pcdProfileOid &&
    populated(profiles[0].universalIdType) === "ISO";
  const profileStatus = declared
    ? "declared"
    : profiles.length
      ? "other"
      : "not-declared";
  if (options.requireProfile !== false && !declared) fail("profile");
  type Patient = {
    -readonly [
      K in keyof Omit<
        PcdPatientResult,
        "orderIndices" | "participationSegmentIndices"
      >
    ]: PcdPatientResult[K];
  } & { orderIndices: number[]; participationSegmentIndices: number[] };
  type Order = Omit<
    PcdOrder,
    "observationIndices" | "participationSegmentIndices" | "noteSegmentIndices"
  > & {
    observationIndices: number[];
    participationSegmentIndices: number[];
    noteSegmentIndices: number[];
  };
  type Observation = {
    -readonly [
      K in keyof Omit<
        PcdObservation,
        "participationSegmentIndices" | "noteSegmentIndices"
      >
    ]: PcdObservation[K];
  } & { participationSegmentIndices: number[]; noteSegmentIndices: number[] };
  const patients: Patient[] = [],
    orders: Order[] = [],
    observations: Observation[] = [],
    unmodeled: number[] = [],
    pathMaps: Map<string, number>[] = [];
  let patient: Patient | undefined,
    order: Order | undefined,
    observation: Observation | undefined,
    totalSamples = 0,
    attachment: "patient" | "order" | "observation" | null = null;
  const makePatient = (pid: Hl7Segment | undefined, index: number | null) => {
    if (patients.length >= maxPatients) fail("capacity");
    const p: Patient = {
      index: patients.length,
      pidSegmentIndex: index,
      visitSegmentIndex: null,
      identifiers: field(pid?.fields[2], (s) =>
        Object.freeze(
          split(s, d.repetition, d.escape).map((s) => patientIdentifier(s, d)),
        ),
      ),
      orderIndices: [],
      participationSegmentIndices: [],
    };
    patients.push(p);
    return p;
  };
  for (
    let segmentIndex = 1;
    segmentIndex < message.segments.length;
    segmentIndex++
  ) {
    if (options.signal?.aborted) fail("aborted");
    const s = message.segments[segmentIndex],
      f = (n: number) => field(s.fields[n - 1]),
      fc = (n: number) => field(s.fields[n - 1], (v) => coded(v, d)),
      fe = (n: number) => field(s.fields[n - 1], (v) => entity(v, d));
    if (s.name === "PID") {
      if (patient && !patient.orderIndices.length) fail("format");
      patient = makePatient(s, segmentIndex);
      attachment = "patient";
      order = undefined;
      observation = undefined;
      continue;
    }
    if (s.name === "PV1") {
      if (!patient || order || patient.visitSegmentIndex !== null)
        fail("format");
      patient!.visitSegmentIndex = segmentIndex;
      attachment = "patient";
      continue;
    }
    if (s.name === "OBR") {
      if (orders.length >= maxOrders) fail("capacity");
      patient ??= makePatient(undefined, null);
      const service = fc(4),
        c = populated(service),
        waveformKind = codeIs(c, "69121", "MDC")
          ? "continuous"
          : codeIs(c, "69122", "MDC")
            ? "noncontinuous"
            : null;
      order = {
        index: orders.length,
        segmentIndex,
        patientResultIndex: patient!.index,
        setId: f(1),
        placerOrder: fe(2),
        fillerOrder: fe(3),
        service,
        startTime: f(7),
        endTime: f(8),
        resultStatus: f(25),
        waveformKind,
        annotationIndices: [],
        observationIndices: [],
        participationSegmentIndices: [],
        noteSegmentIndices: [],
      };
      orders.push(order);
      patient.orderIndices.push(order.index);
      pathMaps.push(new Map());
      attachment = "order";
      observation = undefined;
      continue;
    }
    if (s.name === "OBX") {
      if (!order || !patient) fail("format");
      const pathValue = populated(f(4));
      if (pathValue === undefined) fail("format");
      const path = pcdPath(pathValue!),
        map = pathMaps[order!.index];
      if (map.has(path.key)) fail("ambiguous");
      map.set(path.key, observations.length);
      const resultStatus = f(11);
      if (resultStatus.presence !== "value") fail("format");
      const valueType = f(2),
        kind = populated(valueType) ?? "",
        identifier = fc(3);
      if (populated(resultStatus) !== "X" && !kind) fail("format");
      if (identifier.presence !== "value") fail("format");
      const value = field(s.fields[4], (v) =>
        observationValue(v, kind, d, maxSamples),
      );
      if (value.presence === "value" && value.value.kind === "NA") {
        totalSamples += value.value.samples.length;
        if (totalSamples > maxTotal) fail("capacity");
      }
      observation = {
        index: observations.length,
        segmentIndex,
        patientResultIndex: patient!.index,
        orderIndex: order!.index,
        setId: f(1),
        valueType,
        identifier,
        path,
        value,
        units: fc(6),
        referenceRange: f(7),
        abnormalFlags: field(s.fields[7], (v) =>
          split(v, d.repetition, d.escape),
        ),
        probability: f(9),
        natureOfAbnormalTest: field(s.fields[9], (v) =>
          split(v, d.repetition, d.escape),
        ),
        resultStatus: f(11),
        effectiveReferenceDate: f(12),
        accessChecks: f(13),
        observationTime: f(14),
        producer: fc(15),
        responsibleObserver: field(s.fields[15], (v) =>
          composite(single(v, d), d),
        ),
        methods: field(s.fields[16], (v) =>
          Object.freeze(
            split(v, d.repetition, d.escape).map((v) => coded(v, d)),
          ),
        ),
        equipment: fe(18),
        analysisTime: f(19),
        sites: field(s.fields[19], (v) =>
          Object.freeze(
            split(v, d.repetition, d.escape).map((v) => coded(v, d)),
          ),
        ),
        participationSegmentIndices: [],
        noteSegmentIndices: [],
        effectiveTime: {
          field: field(undefined),
          source: "none",
          observationIndex: null,
        },
        effectiveEquipment: { field: field(undefined), observationIndex: null },
      };
      observations.push(observation);
      attachment = "observation";
      order!.observationIndices.push(observation.index);
      continue;
    }
    if (s.name === "NTE") {
      if (attachment === "observation" && observation)
        observation.noteSegmentIndices.push(segmentIndex);
      else if (attachment === "order" && order)
        order.noteSegmentIndices.push(segmentIndex);
      else unmodeled.push(segmentIndex);
      continue;
    }
    if (s.name === "PRT") {
      if (attachment === "observation" && observation)
        observation.participationSegmentIndices.push(segmentIndex);
      else if (attachment === "order" && order)
        order.participationSegmentIndices.push(segmentIndex);
      else if (attachment === "patient" && patient)
        patient.participationSegmentIndices.push(segmentIndex);
      else unmodeled.push(segmentIndex);
      continue;
    }
    attachment = null;
    unmodeled.push(segmentIndex);
  }
  if (!orders.length || patients.some((p) => !p.orderIndices.length))
    fail("format");
  // Resolve by numeric ancestry within this OBR only. Explicit null stops inheritance;absent/empty can inherit.
  for (const o of observations) {
    const map = pathMaps[o.orderIndex],
      ancestors = o.path.ancestorKeys
        .map((k) => map.get(k))
        .filter((i): i is number => i !== undefined)
        .map((i) => observations[i]);
    const time = [o, ...ancestors].find(
      (a) =>
        a.observationTime.presence !== "absent" &&
        a.observationTime.presence !== "empty",
    );
    o.effectiveTime = Object.freeze(
      time
        ? {
            field: time.observationTime,
            source: "obx",
            observationIndex: time.index,
          }
        : {
            field: orders[o.orderIndex].startTime,
            source:
              orders[o.orderIndex].startTime.presence === "value"
                ? "obr"
                : "none",
            observationIndex: null,
          },
    );
    const equipment = [o, ...ancestors].find(
      (a) =>
        a.equipment.presence !== "absent" && a.equipment.presence !== "empty",
    );
    o.effectiveEquipment = Object.freeze({
      field: equipment?.equipment ?? field(undefined),
      observationIndex: equipment?.index ?? null,
    });
  }
  const nativeObs = Object.freeze(
    observations.map((o) =>
      Object.freeze({
        ...o,
        participationSegmentIndices: Object.freeze(
          o.participationSegmentIndices,
        ),
        noteSegmentIndices: Object.freeze(o.noteSegmentIndices),
      }),
    ),
  );
  const nativeOrders = Object.freeze(
    orders.map((o) =>
      Object.freeze({
        ...o,
        annotationIndices: Object.freeze(
          o.waveformKind
            ? o.observationIndices.filter(
                (i) =>
                  nativeObs[i].path.parts.length === 4 &&
                  isPcdAnnotation(nativeObs[i]),
              )
            : [],
        ),
        observationIndices: Object.freeze(o.observationIndices),
        participationSegmentIndices: Object.freeze(
          o.participationSegmentIndices,
        ),
        noteSegmentIndices: Object.freeze(o.noteSegmentIndices),
      }),
    ),
  );
  return Object.freeze({
    message,
    profileIds: Object.freeze(profiles),
    profileStatus,
    patients: Object.freeze(
      patients.map((p) =>
        Object.freeze({
          ...p,
          orderIndices: Object.freeze(p.orderIndices),
          participationSegmentIndices: Object.freeze(
            p.participationSegmentIndices,
          ),
        }),
      ),
    ),
    orders: nativeOrders,
    observations: nativeObs,
    waveforms:
      options.waveforms === "preserve"
        ? Object.freeze([])
        : waveforms(nativeOrders, nativeObs),
    unmodeledSegmentIndices: Object.freeze(unmodeled),
  });
}
