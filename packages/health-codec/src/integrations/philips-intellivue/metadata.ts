import {
  IntellivueError as E,
  type IntellivueMetadataAttributeValue,
  type IntellivueText,
  type IntellivueLabel,
  type IntellivueAlarm,
  type IntellivueAlertInfo,
} from "./types.js";
import { Cursor, object } from "./binary.js";
import {
  decodeIntellivueFloat,
  decodeIntellivueMeasurementState,
} from "./values.js";
/** Additional native layouts pinned to guide453564588011. Unknown enum/flag values remain numeric. */
export const intellivueMetadataDefinitions = Object.freeze({
  0x0902: { name: "NOM_ATTR_AL_MON_P_AL_LIST", layout: "alarms" },
  0x0904: { name: "NOM_ATTR_AL_MON_T_AL_LIST", layout: "alarms" },
  0x090c: { name: "NOM_ATTR_ALTITUDE", layout: "i16" },
  0x090d: { name: "NOM_ATTR_AREA_APPL", layout: "u16" },
  0x0911: { name: "NOM_ATTR_COLOR", layout: "u16" },
  0x0916: { name: "NOM_ATTR_DEV_AL_COND", layout: "device-alert" },
  0x0917: { name: "NOM_ATTR_DISP_RES", layout: "resolution" },
  0x091a: { name: "NOM_ATTR_GRID_VIS_I16", layout: "grid" },
  0x091d: { name: "NOM_ATTR_ID_ASSOC_NO", layout: "u16" },
  0x091e: { name: "NOM_ATTR_ID_BED_LABEL", layout: "text" },
  0x0921: { name: "NOM_ATTR_ID_HANDLE", layout: "u16" },
  0x0924: { name: "NOM_ATTR_ID_LABEL", layout: "u32" },
  0x0927: { name: "NOM_ATTR_ID_LABEL_STRING", layout: "text" },
  0x0928: { name: "NOM_ATTR_ID_MODEL", layout: "model" },
  0x092d: { name: "NOM_ATTR_ID_PROD_SPECN", layout: "production" },
  0x0935: { name: "NOM_ATTR_LINE_FREQ", layout: "u16" },
  0x0937: { name: "NOM_ATTR_LOCALIZN", layout: "localization" },
  0x093c: { name: "NOM_ATTR_METRIC_INFO_LABEL", layout: "u32" },
  0x093d: { name: "NOM_ATTR_METRIC_INFO_LABEL_STR", layout: "text" },
  0x093f: { name: "NOM_ATTR_METRIC_SPECN", layout: "metric" },
  0x0940: { name: "NOM_ATTR_METRIC_STAT", layout: "u16" },
  0x0945: { name: "NOM_ATTR_MODE_MSMT", layout: "u16" },
  0x0946: { name: "NOM_ATTR_MODE_OP", layout: "u16" },
  0x0948: { name: "NOM_ATTR_NOM_VERS", layout: "u32" },
  0x0956: { name: "NOM_ATTR_PT_BSA", layout: "measure" },
  0x0957: { name: "NOM_ATTR_PT_DEMOG_ST", layout: "u16" },
  0x095a: { name: "NOM_ATTR_PT_LIFETIME_ID", layout: "text" },
  0x095c: { name: "NOM_ATTR_PT_NAME_FAMILY", layout: "text" },
  0x095d: { name: "NOM_ATTR_PT_NAME_GIVEN", layout: "text" },
  0x0961: { name: "NOM_ATTR_PT_SEX", layout: "u16" },
  0x0962: { name: "NOM_ATTR_PT_TYPE", layout: "u16" },
  0x0964: { name: "NOM_ATTR_SA_CALIB_I16", layout: "calibration" },
  0x096a: { name: "NOM_ATTR_SA_RANGE_PHYS_I16", layout: "range" },
  0x0984: { name: "NOM_ATTR_SYS_ID", layout: "bytes" },
  0x0985: { name: "NOM_ATTR_SYS_SPECN", layout: "system-spec" },
  0x099e: { name: "NOM_ATTR_VAL_ENUM_OBS", layout: "enum" },
  0x09a7: { name: "NOM_ATTR_VMS_MDS_STAT", layout: "u16" },
  0x09d8: { name: "NOM_ATTR_PT_AGE", layout: "measure" },
  0x09dc: { name: "NOM_ATTR_PT_HEIGHT", layout: "measure" },
  0x09df: { name: "NOM_ATTR_PT_WEIGHT", layout: "measure" },
  0x0a16: { name: "NOM_ATTR_SA_FIXED_VAL_SPECN", layout: "fixed" },
  0x0a1e: { name: "NOM_ATTR_PT_PACED_MODE", layout: "u16" },
  0xf100: { name: "NOM_ATTR_NET_ADDR_INFO", layout: "network" },
  0xf101: { name: "NOM_ATTR_PCOL_SUPPORT", layout: "protocol" },
  0xf129: { name: "NOM_ATTR_PT_NOTES1", layout: "text" },
  0xf12a: { name: "NOM_ATTR_PT_NOTES2", layout: "text" },
  0xf13e: { name: "NOM_ATTR_TIME_PD_POLL", layout: "u32" },
  0xf1ec: { name: "NOM_ATTR_PT_BSA_FORMULA", layout: "u16" },
  0xf1fa: { name: "NOM_ATTR_MDS_GEN_INFO", layout: "general" },
  0xf228: { name: "NOM_ATTR_POLL_OBJ_PRIO_NUM", layout: "u16" },
  0xf239: { name: "NOM_ATTR_POLL_NU_PRIO_LIST", layout: "text-ids" },
  0xf23a: { name: "NOM_ATTR_POLL_RTSA_PRIO_LIST", layout: "text-ids" },
  0xf294: { name: "NOM_ATTR_METRIC_MODALITY", layout: "u16" },
} as const);
for (const entry of Object.values(intellivueMetadataDefinitions))
  Object.freeze(entry);
function text(c: Cursor): IntellivueText {
  const bytes = c.take(c.u16());
  if (bytes.length % 2) throw new E("format");
  let value = "";
  for (let i = 0; i < bytes.length; i += 512) {
    const chunk: number[] = [];
    for (let j = i; j < Math.min(i + 512, bytes.length); j += 2)
      chunk.push(bytes[j] * 256 + bytes[j + 1]);
    value += String.fromCharCode(...chunk);
  }
  return Object.freeze({
    text: value,
    bytes,
    terminalNul: value.endsWith("\0"),
  });
}
function label(c: Cursor): IntellivueLabel {
  const bytes = c.take(c.u16());
  if (bytes.length % 2) throw new E("format");
  let ascii: string | null = "";
  for (const b of bytes) {
    if (b > 127) {
      ascii = null;
      break;
    }
    ascii += String.fromCharCode(b);
  }
  return Object.freeze({ bytes, ascii });
}
function alarm(c: Cursor): IntellivueAlarm {
  const start = c.at,
    source = c.u16(),
    code = c.u16(),
    alertType = c.u16(),
    alertState = c.u16(),
    managed = object(c),
    choice = c.u16(),
    v = c.child(c.u16()),
    payload = c.bytes.subarray(v.at, v.end);
  let decoded: IntellivueAlertInfo["decoded"];
  if (choice === 513 || choice === 516) {
    const instanceNumber = v.u16(),
      textId = v.u32(),
      priority = v.u16(),
      flags = v.u16();
    decoded =
      choice === 513
        ? Object.freeze({
            kind: "general",
            instanceNumber,
            textId,
            priority,
            flags,
          })
        : Object.freeze({
            kind: "string",
            instanceNumber,
            textId,
            priority,
            flags,
            label: text(v),
          });
  } else {
    decoded = Object.freeze({ kind: "opaque" });
    v.take(v.end - v.at);
  }
  v.done();
  return Object.freeze({
    source,
    code,
    alertType,
    alertState,
    object: managed,
    info: Object.freeze({ choice, payload, decoded }),
    raw: c.bytes.subarray(start, c.at),
  });
}
export function metadataAttribute(
  id: number,
  c: Cursor,
): IntellivueMetadataAttributeValue | undefined {
  const d =
    intellivueMetadataDefinitions[
      id as keyof typeof intellivueMetadataDefinitions
    ];
  if (!d) return;
  switch (d.layout) {
    case "text":
      return { kind: "text", value: text(c) };
    case "bytes":
      return { kind: "byte-string", bytes: label(c).bytes };
    case "u16":
      return { kind: "unsigned-16", value: c.u16() };
    case "u32":
      return { kind: "unsigned-32", value: c.u32() };
    case "i16": {
      const value = c.u16();
      return {
        kind: "signed-16",
        value: value >= 32768 ? value - 65536 : value,
      };
    }
    case "resolution":
      return {
        kind: "display-resolution",
        prePoint: c.u8(),
        postPoint: c.u8(),
      };
    case "metric":
      return {
        kind: "metric-spec",
        updatePeriodTicks125us: c.u32(),
        category: c.u16(),
        access: c.u16(),
        structure: c.u8(),
        componentCount: c.u8(),
        relevance: c.u16(),
      };
    case "range":
      return {
        kind: "scaled-range",
        lowerScaled: c.u16(),
        upperScaled: c.u16(),
      };
    case "fixed":
      return {
        kind: "sample-fixed-values",
        entries: c.list(4, (v) =>
          Object.freeze({ id: v.u16(), value: v.u16() }),
        ),
      };
    case "grid":
      return {
        kind: "visual-grid",
        entries: c.list(8, (v) =>
          Object.freeze({
            absoluteValue: decodeIntellivueFloat(v.u32()),
            scaledValue: v.u16(),
            level: v.u16(),
          }),
        ),
      };
    case "calibration":
      return {
        kind: "sample-calibration",
        lowerAbsolute: decodeIntellivueFloat(c.u32()),
        upperAbsolute: decodeIntellivueFloat(c.u32()),
        lowerScaled: c.u16(),
        upperScaled: c.u16(),
        increment: c.u16(),
        calibrationType: c.u16(),
      };
    case "measure":
      return {
        kind: "patient-measurement",
        value: decodeIntellivueFloat(c.u32()),
        unitCode: c.u16(),
      };
    case "enum": {
      const physioId = c.u16(),
        state = decodeIntellivueMeasurementState(c.u16()),
        choice = c.u16(),
        v = c.child(c.u16()),
        payload = c.bytes.subarray(v.at, v.end);
      let value: Extract<
        IntellivueMetadataAttributeValue,
        { kind: "enum-observation" }
      >["value"];
      if (choice === 1)
        value = Object.freeze({ kind: "object-id", objectId: v.u16() });
      else if (choice === 4)
        value = Object.freeze({
          kind: "object-value",
          objectId: v.u16(),
          numericValue: decodeIntellivueFloat(v.u32()),
          unitCode: v.u16(),
        });
      else {
        value = Object.freeze({ kind: "opaque" });
        v.take(v.end - v.at);
      }
      v.done();
      return {
        kind: "enum-observation",
        physioId,
        state,
        choice,
        payload,
        value,
      };
    }
    case "model":
      return {
        kind: "system-model",
        manufacturer: label(c),
        modelNumber: label(c),
      };
    case "localization":
      return {
        kind: "localization",
        textCatalogRevision: c.u32(),
        language: c.u16(),
        format: c.u16(),
      };
    case "system-spec":
      return {
        kind: "system-spec",
        entries: c.list(4, (p) => {
          const componentId = p.u16(),
            v = p.child(p.u16()),
            payload = p.bytes.subarray(v.at, v.end);
          const objectSupport =
            componentId === 258
              ? v.list(8, (q) =>
                  Object.freeze({
                    partition: q.u16(),
                    code: q.u16(),
                    maxInstances: q.u32(),
                  }),
                )
              : null;
          if (objectSupport === null) v.take(v.end - v.at);
          v.done();
          return Object.freeze({ componentId, payload, objectSupport });
        }),
      };
    case "general":
      return {
        kind: "general-system-info",
        entries: c.list(4, (p) => {
          const choice = p.u16(),
            v = p.child(p.u16()),
            payload = p.bytes.subarray(v.at, v.end);
          const systemPulse =
            choice === 1
              ? Object.freeze({ source: object(v), alarmSource: object(v) })
              : null;
          if (systemPulse === null) v.take(v.end - v.at);
          v.done();
          return Object.freeze({ choice, payload, systemPulse });
        }),
      };
    case "production":
      return {
        kind: "production-spec",
        entries: c.list(6, (v) =>
          Object.freeze({
            specType: v.u16(),
            componentId: v.u16(),
            label: label(v),
          }),
        ),
      };
    case "device-alert":
      return {
        kind: "device-alert",
        state: c.u16(),
        changeCount: c.u16(),
        maxPatientAlarm: c.u16(),
        maxTechnicalAlarm: c.u16(),
        maxAudibleAlarm: c.u16(),
      };
    case "alarms":
      return {
        kind: "alarm-list",
        category: id === 0x0902 ? "patient" : "technical",
        alarms: c.list(18, alarm),
      };
    case "protocol":
      return {
        kind: "protocol-support",
        entries: c.list(8, (v) =>
          Object.freeze({
            applicationProtocol: v.u16(),
            transportProtocol: v.u16(),
            port: v.u16(),
            options: v.u16(),
          }),
        ),
      };
    case "network":
      return {
        kind: "network-address",
        mac: c.take(6),
        ip: c.take(4),
        subnetMask: c.take(4),
      };
    case "text-ids":
      return { kind: "text-id-list", values: c.list(4, (v) => v.u32()) };
  }
}
