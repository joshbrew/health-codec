import {
  esphomeNativeSchemas as schemas,
  esphomeNativeMessageId,
  encodeEsphomeProtobuf,
} from "health-codec/local/esphome/native";
import { esphomeEntityProfiles } from "health-codec-node/esphome/session";
export function packet(name, data) {
  return {
    type: esphomeNativeMessageId(name),
    wire: Buffer.from(encodeEsphomeProtobuf(name, data)).toString("base64"),
  };
}
export const deviceBindings = {
  heartRate: { domain: "sensor", objectId: "pulse" },
  sleep: { domain: "text_sensor", name: "Sleep" },
  activity: { domain: "binary_sensor", key: 2 },
};
export function selectedFixture() {
  return {
    catalog: [
      packet("ListEntitiesSensorResponse", {
        key: 0x89abcdef,
        object_id: "pulse",
        name: "Pulse & 温度",
        unit_of_measurement: "bpm",
      }),
      packet("ListEntitiesBinarySensorResponse", {
        key: 2,
        object_id: "movement",
        name: "Movement",
      }),
      packet("ListEntitiesTextSensorResponse", {
        key: 3,
        object_id: "sleep",
        name: "Sleep",
      }),
      packet("ListEntitiesButtonResponse", {
        key: 4,
        object_id: "button",
        name: "Button",
      }),
      packet("ListEntitiesServicesResponse", {
        key: 5,
        name: "Save",
        args: [{ name: "label", type: 3 }],
      }),
    ],
    states: [
      packet("SensorStateResponse", {
        key: 0x89abcdef,
        state: 0,
        missing_state: false,
      }),
      packet("BinarySensorStateResponse", { key: 2, state: false }),
      packet("TextSensorStateResponse", { key: 3, state: "" }),
    ],
  };
}
export function domainFixture(domain) {
  const p = esphomeEntityProfiles[domain],
    data = { key: 0, object_id: domain, name: "Value", device_id: 0 };
  if (domain === "sensor" || domain === "number")
    data.unit_of_measurement = "native";
  const info = Object.fromEntries(
      Object.entries(data).filter(([k]) =>
        Object.hasOwn(schemas[p.info].fields, k),
      ),
    ),
    catalog = [packet(p.info, info)],
    state = { key: 0, device_id: 0 };
  if (p.state) {
    const fields = schemas[p.state].fields;
    for (const [k, f] of Object.entries(fields)) {
      if (k === "key" || k === "device_id") continue;
      if (f.repeated) state[k] = [1, -2, 0];
      else if (f.type === "string") state[k] = k === "event_type" ? "beat" : "";
      else if (f.type === "bytes") state[k] = Uint8Array.of(0, 255);
      else if (f.type === "bool") state[k] = false;
      else if (f.type === "uint64") state[k] = 0n;
      else state[k] = 0;
    }
  }
  return {
    catalog,
    states: p.state ? [packet(p.state, state)] : [],
    expected: state,
  };
}
