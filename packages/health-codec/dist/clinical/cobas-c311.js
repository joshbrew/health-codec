// src/integrations/cobas-c311/parser.ts
import {
  AstmError
} from "./astm.js";
import { astmField, parseAstmMessage } from "./astm.js";

// src/integrations/cobas-c311/field-map.ts
var cobasC311Fields = {
  header: {
    delimiterCharacters: 2,
    senderId: 5,
    receiverId: 10,
    messageType: 11,
    processingId: 12,
    version: 13
  },
  termination: {
    sequence: 2,
    code: 3
  },
  query: {
    sequence: 2,
    startingRangeId: 3,
    testId: 5,
    requestStatus: 13
  },
  patient: {
    sequence: 2,
    birthDate: 8,
    sex: 9,
    age: 15
  },
  order: {
    sequence: 2,
    specimenId: 3,
    instrumentSpecimenId: 4,
    testId: 5,
    priority: 6,
    collectedAt: 8,
    actionCode: 12,
    specimenDescriptor: 16,
    reportedAt: 23,
    reportType: 26
  },
  "order-comment": {
    sequence: 2,
    source: 3,
    text: 4,
    type: 5
  },
  "result-comment": {
    sequence: 2,
    source: 3,
    text: 4,
    type: 5
  },
  "comment-unknown": {
    sequence: 2,
    source: 3,
    text: 4,
    type: 5
  },
  result: {
    sequence: 2,
    testId: 3,
    value: 4,
    units: 5,
    abnormalFlags: 7,
    status: 9,
    operatorId: 11,
    startedAt: 12,
    instrumentId: 14
  },
  "photometric-calibration": {
    sequence: 2,
    subtype: 3,
    operatorId: 4,
    testId: 5,
    moduleId: 6,
    calibrationAlarm: 7,
    sd: 8,
    standards: 9,
    reagentLot: 10,
    reagentBottle: 11,
    expiredFlag: 12,
    calibratorLot: 13,
    pipettedAt: 14
  },
  "ise-calibration": {
    sequence: 2,
    subtype: 3,
    operatorId: 4,
    moduleId: 5,
    sodiumCalibrationAlarm: 6,
    potassiumCalibrationAlarm: 7,
    chlorideCalibrationAlarm: 8,
    sodiumAlarms: 9,
    potassiumAlarms: 10,
    chlorideAlarms: 11,
    sodium: 12,
    potassium: 13,
    chloride: 14
  },
  absorbance: {
    sequence: 2,
    subtype: 3,
    moduleId: 4,
    cellNumber: 5,
    reactionMinutes: 7,
    pointCount: 8,
    cellBlank: 9,
    deltaAbsorbance: 10
  },
  "manufacturer-unknown": {
    sequence: 2,
    subtype: 3
  },
  unknown: {}
};

// src/integrations/cobas-c311/parser.ts
function projectCobasC311Message(original) {
  const records = [];
  let patient = null, order = null, result = null;
  for (let index = 0; index < original.records.length; index++) {
    const record = original.records[index];
    let kind = "unknown", parentRecordIndex = null;
    switch (record.type) {
      case "H": {
        kind = "header";
        patient = order = result = null;
        const type = astmField(record, 11).repetitions[0]?.[0];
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
        const action = astmField(record, 12).raw, report = astmField(record, 26).raw;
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
        kind = subtype === "PCR" ? "photometric-calibration" : subtype === "ICR" ? "ise-calibration" : subtype === "ABS" ? "absorbance" : "manufacturer-unknown";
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
  return { profile: "cobas-c311-new-mode-v1.3", records, original };
}
function parseCobasC311Message(input, options = {}) {
  return projectCobasC311Message(parseAstmMessage(input, options));
}
function cobasC311Results(message) {
  const comments = /* @__PURE__ */ new Map();
  message.records.forEach((record, index) => {
    if (record.kind === "result-comment" && record.parentRecordIndex !== null) {
      const indices = comments.get(record.parentRecordIndex) ?? [];
      indices.push(index);
      comments.set(record.parentRecordIndex, indices);
    }
  });
  return message.records.flatMap((record, recordIndex) => {
    if (record.kind !== "result") return [];
    const orderRecordIndex = record.parentRecordIndex, order = orderRecordIndex === null ? void 0 : message.records[orderRecordIndex];
    if (!order || order.kind !== "order" || order.parentRecordIndex === null || message.records[order.parentRecordIndex]?.kind !== "patient")
      throw new AstmError("format");
    if (record.native.testId.repetitions.length > 1)
      throw new AstmError("format");
    const parts = record.native.testId.repetitions[0] ?? [], tokens = parts[3]?.split("/") ?? [], action = order.native.actionCode.raw, status = record.native.status.raw;
    return [
      {
        recordIndex,
        orderRecordIndex,
        patientRecordIndex: order.parentRecordIndex,
        sampleKind: action === "N" ? "patient" : action === "Q" ? "quality-control" : "uninterpreted",
        run: status === "F" ? "initial" : status === "C" ? "rerun" : "uninterpreted",
        native: record.native,
        commentRecordIndices: comments.get(recordIndex) ?? [],
        test: {
          applicationCode: tokens[0],
          dilution: tokens[1],
          preDilution: tokens[2],
          extraTokens: tokens.slice(3),
          extraComponents: parts.slice(4)
        }
      }
    ];
  });
}

// src/integrations/cobas-c311/client.ts
import {
  connectAstmMessages
} from "./astm.js";
async function connectCobasC311(input) {
  const connection = await connectAstmMessages(input);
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
        return { ...batch, message: projectCobasC311Message(batch.message) };
      } catch (error) {
        await connection.close();
        throw error;
      }
    }
  });
}

// src/integrations/cobas-c311/device.ts
import { pullDevice } from "../api/local.js";
import { AstmError as AstmError2 } from "./astm.js";
function cobasC311Device(input) {
  const options = { ...input, source: { ...input.source } };
  return pullDevice({
    id: "cobas-c311:new-mode-v1.3",
    transport: "astm-laboratory",
    routes: { events: { read: (c) => c.read(), select: (b) => b.message } },
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new AstmError2("ownership");
      return connectCobasC311({ ...options, signal });
    }
  });
}
export {
  cobasC311Device,
  cobasC311Results,
  connectCobasC311,
  parseCobasC311Message,
  projectCobasC311Message
};
