// src/integrations/sysmex-cs2500/platelets.ts
import { AstmError as AstmError2 } from "./astm.js";

// src/integrations/sysmex-cs2500/results.ts
import { AstmError } from "./astm.js";
function sysmexCs2500Results(message) {
  const comments = /* @__PURE__ */ new Map();
  message.records.forEach((r, i) => {
    if (r.kind === "calibration-comment" && r.parentRecordIndex !== null) {
      const a = comments.get(r.parentRecordIndex) ?? [];
      a.push(i);
      comments.set(r.parentRecordIndex, a);
    }
  });
  return message.records.flatMap((r, recordIndex) => {
    if (r.kind !== "result") return [];
    const oi = r.parentRecordIndex, o = oi === null ? void 0 : message.records[oi];
    if (!o || o.kind !== "order" || o.parentRecordIndex === null || message.records[o.parentRecordIndex]?.kind !== "patient")
      throw new AstmError("format");
    if (r.native.testId.repetitions.length > 1) throw new AstmError("format");
    const p = r.native.testId.repetitions[0] ?? [], action = o.native.actionCode.raw;
    return [
      {
        recordIndex,
        patientRecordIndex: o.parentRecordIndex,
        orderRecordIndex: oi,
        sampleKind: action === "N" ? "sample" : action === "Q" ? "quality-control" : "uninterpreted",
        native: r.native,
        test: {
          code: p[3],
          parameter: p[4],
          dilutionRatio: p[5],
          analysisResultType: p[6],
          extendedRequest: p[7],
          extendedResult: p[8],
          reflexRequest: p[9],
          replication: p[10],
          extraComponents: p.slice(11)
        },
        calibrationCommentRecordIndices: comments.get(recordIndex) ?? []
      }
    ];
  });
}
function sysmexCs2500Calibrations(message) {
  return message.records.flatMap((r, recordIndex) => {
    if (r.kind !== "calibration-comment") return [];
    if (r.parentRecordIndex === null || message.records[r.parentRecordIndex]?.kind !== "result")
      throw new AstmError("format");
    const a = r.native.text.repetitions, p = a[0] ?? [];
    return [
      {
        recordIndex,
        resultRecordIndex: r.parentRecordIndex,
        native: r.native,
        testCode: p[1],
        analyzedDate: p[2],
        calibrationId: p[3],
        calibratorLot: p[4],
        extraComponents: p.slice(5),
        extraRepetitions: a.slice(1)
      }
    ];
  });
}
function sysmexCs2500ReagentLots(message) {
  return message.records.flatMap((r, recordIndex) => {
    if (r.kind !== "reagent-lot-comment") return [];
    if (r.parentRecordIndex === null || message.records[r.parentRecordIndex]?.kind !== "order")
      throw new AstmError("format");
    const a = r.native.text.repetitions;
    return [
      {
        recordIndex,
        orderRecordIndex: r.parentRecordIndex,
        native: r.native,
        groupCode: a[0]?.[1],
        reagents: a.map((p, i) => {
          const j = i === 0 ? 2 : 0;
          return { name: p[j], lot: p[j + 1], extraComponents: p.slice(j + 2) };
        })
      }
    ];
  });
}

// src/integrations/sysmex-cs2500/ous-reference.ts
var cs2500OusEvaluations = /* @__PURE__ */ (() => {
  const values = {
    "~Abs PPP": {
      unit: "mOD",
      format: " #####",
      scope: "measurement"
    },
    "~Abs PRP_s": {
      unit: "mOD",
      format: " #####",
      scope: "measurement"
    },
    "~Max": {
      unit: "%",
      format: "####.#",
      scope: "measurement"
    },
    "~Fin": {
      unit: "%",
      format: "####.#",
      scope: "measurement"
    },
    "~Lag Phase": {
      unit: "sec",
      format: "####.#",
      scope: "measurement"
    },
    "~AUC": {
      unit: "%*sec",
      format: "######",
      scope: "measurement"
    },
    "~VMax": {
      unit: "%/sec",
      format: " #####",
      scope: "measurement"
    },
    "~VMax Time": {
      unit: "sec",
      format: "  ####",
      scope: "measurement"
    },
    "~VMax Angle": {
      unit: "deg",
      format: "###.##",
      scope: "measurement"
    },
    "~APAL": {
      unit: "",
      format: "  ##.#",
      scope: "sample-calculation"
    },
    "~CPAL": {
      unit: "",
      format: "  ##.#",
      scope: "sample-calculation"
    }
  };
  for (const v of Object.values(values)) Object.freeze(v);
  return Object.freeze(values);
})();
var cs2500OusPlateletAssays = /* @__PURE__ */ (() => {
  const values = {
    "ADP%": {
      code: "671",
      unit: "%",
      format: "####.#"
    },
    "ADP2%": {
      code: "672",
      unit: "%",
      format: "####.#"
    },
    "ADP3%": {
      code: "673",
      unit: "%",
      format: "####.#"
    },
    "ADP4%": {
      code: "674",
      unit: "%",
      format: "####.#"
    },
    "ADP5%": {
      code: "675",
      unit: "%",
      format: "####.#"
    },
    "APAL-1%": {
      code: "676",
      unit: "%",
      format: "####.#"
    },
    "APAL-10%": {
      code: "677",
      unit: "%",
      format: "####.#"
    },
    "Epi%": {
      code: "681",
      unit: "%",
      format: "####.#"
    },
    "Epi2%": {
      code: "682",
      unit: "%",
      format: "####.#"
    },
    "Epi3%": {
      code: "683",
      unit: "%",
      format: "####.#"
    },
    "Epi4%": {
      code: "684",
      unit: "%",
      format: "####.#"
    },
    "Epi5%": {
      code: "685",
      unit: "%",
      format: "####.#"
    },
    "Col%": {
      code: "701",
      unit: "%",
      format: "####.#"
    },
    "Col2%": {
      code: "702",
      unit: "%",
      format: "####.#"
    },
    "Col3%": {
      code: "703",
      unit: "%",
      format: "####.#"
    },
    "Col4%": {
      code: "704",
      unit: "%",
      format: "####.#"
    },
    "Col5%": {
      code: "705",
      unit: "%",
      format: "####.#"
    },
    "CPAL-1%": {
      code: "706",
      unit: "%",
      format: "####.#"
    },
    "CPAL-5%": {
      code: "707",
      unit: "%",
      format: "####.#"
    },
    "Ris%": {
      code: "711",
      unit: "%",
      format: "####.#"
    },
    "Ris2%": {
      code: "712",
      unit: "%",
      format: "####.#"
    },
    "Ris3%": {
      code: "713",
      unit: "%",
      format: "####.#"
    },
    "Ris4%": {
      code: "714",
      unit: "%",
      format: "####.#"
    },
    "Ris5%": {
      code: "715",
      unit: "%",
      format: "####.#"
    },
    "Ara%": {
      code: "721",
      unit: "%",
      format: "####.#"
    },
    "Ara2%": {
      code: "722",
      unit: "%",
      format: "####.#"
    },
    "Ara3%": {
      code: "723",
      unit: "%",
      format: "####.#"
    },
    "Ara4%": {
      code: "724",
      unit: "%",
      format: "####.#"
    },
    "Ara5%": {
      code: "725",
      unit: "%",
      format: "####.#"
    }
  };
  for (const v of Object.values(values)) Object.freeze(v);
  return Object.freeze(values);
})();

// src/integrations/sysmex-cs2500/platelets.ts
function sysmexCs2500PlateletResults(message) {
  if (message.profile !== "sysmex-cs2500-ous-3.02-e1394-97")
    throw new AstmError2("input");
  const selected = [];
  for (const result of sysmexCs2500Results(message)) {
    const parameter = result.test.parameter;
    if (parameter === void 0) continue;
    if (Object.hasOwn(cs2500OusEvaluations, parameter)) {
      const name = parameter;
      selected.push({
        kind: "evaluation",
        parameter: name,
        reference: cs2500OusEvaluations[name],
        result
      });
    } else if (parameter.startsWith("~"))
      selected.push({
        kind: "unknown-evaluation",
        parameter,
        reference: void 0,
        result
      });
    else if (parameter === "Platelet" || parameter === "Superimpose")
      selected.push({
        kind: "curve-reference",
        parameter,
        path: result.native.value.raw,
        documentedTime: parameter === "Superimpose" ? "image-created" : "measurement-completed",
        result
      });
    else if (Object.hasOwn(cs2500OusPlateletAssays, parameter)) {
      const name = parameter, reference = cs2500OusPlateletAssays[name];
      if (reference.code === result.test.code)
        selected.push({
          kind: "maximum",
          parameter: name,
          reference,
          result
        });
    }
  }
  return selected;
}

// src/integrations/sysmex-cs2500/profiles.ts
import { AstmError as AstmError3 } from "./astm.js";
var defaultCs2500Profile = "sysmex-cs2500-us-3.01-e1394-97";
function cs2500Profile(value) {
  if (value === void 0) return defaultCs2500Profile;
  if (value !== defaultCs2500Profile && value !== "sysmex-cs2500-ous-3.02-e1394-97")
    throw new AstmError3("input");
  return value;
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/integrations/sysmex-cs2500/client.ts
import { AstmError as AstmError5 } from "./astm.js";
import {
  connectAstmMessages
} from "./astm.js";

// src/integrations/sysmex-cs2500/parser.ts
import {
  AstmError as AstmError4
} from "./astm.js";
import { astmField, parseAstmMessage } from "./astm.js";

// src/integrations/sysmex-cs2500/field-map.ts
var sysmexCs2500Fields = {
  header: {
    recordType: 1,
    delimiters: 2,
    messageControlId: 3,
    accessPassword: 4,
    sender: 5,
    senderAddress: 6,
    reserved: 7,
    senderTelephone: 8,
    senderCharacteristics: 9,
    receiverId: 10,
    comment: 11,
    processingId: 12,
    version: 13,
    messageTime: 14
  },
  patient: {
    recordType: 1,
    sequence: 2,
    practicePatientId: 3,
    laboratoryPatientId: 4,
    patientId: 5,
    patientName: 6,
    motherMaidenName: 7,
    birthDate: 8,
    sex: 9,
    race: 10,
    address: 11,
    reserved: 12,
    telephone: 13,
    physician: 14,
    special1: 15,
    special2: 16,
    height: 17,
    weight: 18,
    diagnosis: 19,
    medications: 20,
    diet: 21,
    practice1: 22,
    practice2: 23,
    admissionDischarge: 24,
    admissionStatus: 25,
    location: 26,
    drg1: 27,
    drg2: 28,
    religion: 29,
    maritalStatus: 30,
    isolation: 31,
    language: 32,
    hospitalService: 33,
    hospitalInstitution: 34,
    dosageCategory: 35
  },
  query: {
    recordType: 1,
    sequence: 2,
    startingRange: 3,
    endingRange: 4,
    testId: 5,
    requestNature: 6,
    requestTime: 7,
    endingRequestTime: 8,
    requestingPhysician: 9,
    requestingTelephone: 10,
    user1: 11,
    user2: 12,
    inquiryType: 13
  },
  order: {
    recordType: 1,
    sequence: 2,
    specimenId: 3,
    instrumentSpecimenId: 4,
    testId: 5,
    priority: 6,
    orderTime: 7,
    collectionTime: 8,
    collectionEnd: 9,
    volume: 10,
    collector: 11,
    actionCode: 12,
    danger: 13,
    clinicalInformation: 14,
    receivedTime: 15,
    specimenDescriptor: 16,
    orderingPhysician: 17,
    physicianTelephone: 18,
    user1: 19,
    user2: 20,
    laboratory1: 21,
    laboratory2: 22,
    reportedTime: 23,
    charge: 24,
    section: 25,
    reportType: 26,
    reserved: 27,
    location: 28,
    infection: 29,
    specimenService: 30,
    institution: 31
  },
  result: {
    recordType: 1,
    sequence: 2,
    testId: 3,
    value: 4,
    units: 5,
    referenceRange: 6,
    abnormalFlags: 7,
    abnormalityNature: 8,
    status: 9,
    normativeChangeTime: 10,
    operator: 11,
    startedTime: 12,
    completedTime: 13,
    instrument: 14
  },
  termination: {
    recordType: 1,
    sequence: 2,
    code: 3
  },
  "calibration-comment": {
    recordType: 1,
    sequence: 2,
    source: 3,
    text: 4,
    format: 5
  },
  "reagent-lot-comment": {
    recordType: 1,
    sequence: 2,
    source: 3,
    text: 4,
    format: 5
  },
  "comment-unknown": {
    recordType: 1,
    sequence: 2,
    source: 3,
    text: 4,
    format: 5
  },
  unknown: {}
};

// src/integrations/sysmex-cs2500/parser.ts
function projectSysmexCs2500Message(original, profile) {
  const d = original.delimiters;
  if (d.field !== "|" || d.repeat !== "\\" || d.component !== "^" || d.escape !== "&")
    throw new AstmError4("format");
  const header = original.records[0], sender = astmField(header, 5), version = astmField(header, 13);
  if (header.type !== "H" || original.records.at(-1)?.type !== "L" || sender.repetitions.length !== 1 || sender.repetitions[0][0] !== "CS-2500" || version.raw !== "E1394-97")
    throw new AstmError4("format");
  const records = [];
  let patient = null, order = null, result = null;
  for (let index = 0; index < original.records.length; index++) {
    const record = original.records[index];
    let kind = "unknown", parentRecordIndex = null;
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
        if (patient === null) throw new AstmError4("format");
        if (!["absent", "empty"].includes(astmField(record, 3).state) || !["absent", "empty"].includes(astmField(record, 5).state))
          throw new AstmError4("format");
        kind = "order";
        parentRecordIndex = patient;
        order = index;
        result = null;
        break;
      case "R":
        if (order === null) throw new AstmError4("format");
        kind = "result";
        parentRecordIndex = order;
        result = index;
        break;
      case "C": {
        const annotation = astmField(record, 4), code = annotation.repetitions[0]?.[0];
        if (astmField(record, 3).raw === "I" && astmField(record, 5).raw === "I" && order !== null && result !== null) {
          if (code === "CAL") {
            kind = "calibration-comment";
            parentRecordIndex = result;
          } else if (code === "LOT") {
            kind = "reagent-lot-comment";
            parentRecordIndex = order;
          } else kind = "comment-unknown";
        } else kind = "comment-unknown";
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
        astmField(record, position)
      ])
    );
    records.push({
      kind,
      native,
      record,
      parentRecordIndex
    });
  }
  return { profile, records, original };
}
function parseSysmexCs2500Message(input, options = {}) {
  if (!options || typeof options !== "object" || Array.isArray(options))
    throw new AstmError4("input");
  const d = Object.getOwnPropertyDescriptor(options, "profile");
  if (d && !("value" in d) || !d && "profile" in options)
    throw new AstmError4("input");
  const profile = cs2500Profile(d?.value);
  const original = parseAstmMessage(input, options);
  if (original.raw.length !== input.byteLength) throw new AstmError4("format");
  return projectSysmexCs2500Message(original, profile);
}

// src/integrations/sysmex-cs2500/client.ts
var keys = [
  "profile",
  "source",
  "openPort",
  "signal",
  "mode",
  "acceptFrame",
  "allowSession",
  "onProtocol",
  "timeoutMs",
  "closeTimeoutMs",
  "maxChunkBytes",
  "maxFrameTextBytes",
  "maxRejectedEvents",
  "maxRecordBytes",
  "maxMessageBytes",
  "maxRecords",
  "maxFields",
  "maxMessageFrames",
  "maxNativeFrameBytes"
];
function own(value, allowed) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new AstmError5("input");
  const d = Object.getOwnPropertyDescriptors(value), copy = {};
  for (const key of Reflect.ownKeys(d)) {
    if (typeof key !== "string" || !allowed.includes(key) || !("value" in d[key]))
      throw new AstmError5("input");
    copy[key] = d[key].value;
  }
  return copy;
}
function cs2500Options(input) {
  const o = own(input, keys), source = own(o.source, [
    "targetUserId",
    "connectionId",
    "deviceId",
    "transport"
  ]);
  if (!Object.hasOwn(input, "profile") && "profile" in input)
    throw new AstmError5("input");
  for (const v of Object.values(source))
    if (typeof v !== "string" || !v.trim() || v.length > 256 || v.includes("\0"))
      throw new AstmError5("input");
  if (Object.keys(source).length !== 4 || !["tcp", "serial"].includes(source.transport))
    throw new AstmError5("input");
  if (o.maxFrameTextBytes !== void 0 && (!Number.isSafeInteger(o.maxFrameTextBytes) || Number(o.maxFrameTextBytes) < 1 || Number(o.maxFrameTextBytes) > 63993))
    throw new AstmError5("input");
  if (o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new AstmError5("input");
  return Object.freeze({
    ...o,
    profile: cs2500Profile(o.profile),
    source: createSource(source),
    maxFrameTextBytes: o.maxFrameTextBytes ?? 63993
  });
}
async function connectSysmexCs2500(input) {
  const options = cs2500Options(input), connection = await connectAstmMessages(options);
  return Object.freeze({
    api: connection.api,
    get closed() {
      return connection.closed;
    },
    stats: () => connection.stats(),
    close: () => connection.close(),
    async read() {
      const batch = await connection.read();
      try {
        return {
          ...batch,
          message: projectSysmexCs2500Message(batch.message, options.profile)
        };
      } catch (e) {
        await connection.close();
        throw e;
      }
    }
  });
}

// src/integrations/sysmex-cs2500/device.ts
import { pullDevice } from "../api/local.js";
import { AstmError as AstmError6 } from "./astm.js";
function sysmexCs2500Device(input) {
  const options = cs2500Options(input);
  return pullDevice({
    id: options.profile.replace("sysmex-cs2500-", "sysmex-cs2500:"),
    transport: "astm-laboratory",
    routes: { events: { read: (c) => c.read(), select: (b) => b.message } },
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Array.isArray(setup) || Reflect.ownKeys(setup).some((key) => key !== "signal"))
        throw new AstmError6("ownership");
      const request = Object.getOwnPropertyDescriptor(setup, "signal");
      if (request && (!("value" in request) || request.value !== void 0 && !(request.value instanceof AbortSignal)))
        throw new AstmError6("input");
      const signals = [
        signal,
        ...options.signal ? [options.signal] : [],
        ...request?.value ? [request.value] : []
      ];
      return connectSysmexCs2500({
        ...options,
        signal: signals.length === 1 ? signal : AbortSignal.any(signals)
      });
    }
  });
}
export {
  connectSysmexCs2500,
  parseSysmexCs2500Message,
  sysmexCs2500Calibrations,
  sysmexCs2500Device,
  sysmexCs2500PlateletResults,
  sysmexCs2500ReagentLots,
  sysmexCs2500Results
};
