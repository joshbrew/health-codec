// src/integrations/atellica/parser.ts
import {
  AstmError
} from "./astm.js";
import {
  parseAstmMessage,
  astmField,
  decodeAstmEscapes
} from "./astm.js";

// src/integrations/atellica/field-map.ts
var atellicaFields = {
  header: {
    delimiterCharacters: 2,
    senderId: 5,
    receiverId: 10,
    processingId: 12,
    version: 13,
    generatedAt: 14
  },
  patient: {
    sequence: 2,
    practiceAssignedId: 3,
    laboratoryId: 4,
    name: 6,
    birthDate: 8,
    sex: 9,
    attendingPhysician: 14,
    species: 15,
    patientStatus: 25,
    location: 26
  },
  order: {
    sequence: 2,
    specimenId: 3,
    tests: 5,
    priority: 6,
    orderedAt: 7,
    collectedAt: 8,
    actionCodes: 12,
    receivedAt: 15,
    specimenDescriptor: 16,
    instrument: 25,
    reportType: 26
  },
  result: {
    sequence: 2,
    testId: 3,
    value: 4,
    units: 5,
    referenceRange: 6,
    abnormalFlags: 7,
    status: 9,
    operators: 11,
    completedAt: 13,
    instrument: 14
  },
  comment: {
    sequence: 2,
    source: 3,
    comment: 4,
    commentType: 5
  },
  query: {
    sequence: 2,
    startingIds: 3,
    endingIds: 4,
    tests: 5,
    timeLimitNature: 6,
    beginDate: 7,
    endDate: 8,
    requestStatus: 13
  },
  "manufacturer-order": {
    sequence: 2,
    identifier: 3,
    controlName: 4,
    controlLot: 5
  },
  "manufacturer-calibration": {
    sequence: 2,
    identifier: 3,
    calibrationLot: 4,
    calibratorName: 5,
    reagentLot: 6,
    reagentPack: 7,
    expiresAt: 8
  },
  "manufacturer-assay": {
    sequence: 2,
    identifier: 3,
    testCode: 4,
    specimenType: 5,
    action: 6,
    instrument: 7
  },
  "manufacturer-diagnostic": {
    sequence: 2,
    identifier: 3,
    diagnosticData: 4
  },
  "manufacturer-unknown": {
    sequence: 2,
    identifier: 3
  },
  termination: {
    sequence: 2,
    code: 3
  },
  unknown: {}
};

// src/integrations/atellica/parser.ts
function codes(record, number) {
  return astmField(record, number).repetitions.map(
    (c) => decodeAstmEscapes(c[0] ?? "", record.delimiters, { oddHex: "last-nibble" })
  );
}
function sampleKind(record) {
  const values = codes(record, 12), q = values.includes("Q"), c = values.includes("C");
  return q && c ? "ambiguous" : q ? "quality-control" : c ? "calibration" : "patient-or-unspecified";
}
function projectAtellicaMessage(original) {
  const records = [];
  let patient = null, order = null, result = null, lastParent = 0;
  for (let index = 0; index < original.records.length; index++) {
    const record = original.records[index], type = record.type.toUpperCase();
    let kind = "unknown", parentRecordIndex = lastParent;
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
      if (parts?.length === 4 && parts[0] === "SHD" && parts[1] === "CEN:NG" && parts[2] === "V1") {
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
        astmField(record, position)
      ])
    );
    records.push({ kind, native, record, parentRecordIndex });
  }
  return { profile: "atellica-lis-rev12", records, original };
}
function parseAtellicaMessage(input, options = {}) {
  return projectAtellicaMessage(parseAstmMessage(input, options));
}
function atellicaResults(message) {
  const comments = /* @__PURE__ */ new Map();
  message.records.forEach((record, index) => {
    if (record.kind === "comment" && record.parentRecordIndex !== null) {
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
    const parts = record.native.testId.repetitions[0] ?? [];
    return [
      {
        recordIndex,
        orderRecordIndex,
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
          setId: parts[8]
        }
      }
    ];
  });
}

// src/integrations/atellica/client.ts
import {
  connectAstmMessages
} from "./astm.js";
async function connectAtellica(input) {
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
        return { ...batch, message: projectAtellicaMessage(batch.message) };
      } catch (error) {
        await connection.close();
        throw error;
      }
    }
  });
}

// src/integrations/atellica/device.ts
import { pullDevice } from "../api/local.js";
import { AstmError as AstmError2 } from "./astm.js";
function atellicaDevice(input) {
  const options = { ...input, source: { ...input.source } };
  return pullDevice({
    id: "atellica:lis-rev12",
    transport: "astm-laboratory",
    routes: { events: { read: (c) => c.read(), select: (b) => b.message } },
    connect(setup, signal) {
      if (!setup || typeof setup !== "object" || Object.keys(setup).length)
        throw new AstmError2("ownership");
      return connectAtellica({ ...options, signal });
    }
  });
}
export {
  atellicaDevice,
  atellicaResults,
  connectAtellica,
  parseAtellicaMessage
};
