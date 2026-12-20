// src/integrations/and-medical/client.ts
import { connectStandardBle, standardBleProfiles, standardSensorProfiles } from "./standard/index.js";
var definitions = Object.freeze({
  "ua-651ble": Object.freeze({ model: "ua-651ble", metric: "bloodPressure", profile: standardBleProfiles.bloodPressure }),
  "ua-656ble": Object.freeze({ model: "ua-656ble", metric: "bloodPressure", profile: standardBleProfiles.bloodPressure }),
  "uc-352ble": Object.freeze({ model: "uc-352ble", metric: "weight", profile: standardBleProfiles.weight }),
  "ut-201ble-a": Object.freeze({ model: "ut-201ble-a", metric: "temperature", profile: standardSensorProfiles.temperature })
});
function getAndMedicalModel(model) {
  if (!Object.hasOwn(definitions, model)) throw new TypeError("Unsupported A&D model");
  return definitions[model];
}
async function connectAndMedical(model, options) {
  const selected = getAndMedicalModel(model), base = selected.profile, expected = options.expectedDeviceId, onMeasurement = options.onMeasurement;
  if (expected !== void 0 && (typeof expected !== "string" || !expected.trim() || expected.length > 256)) throw new TypeError("Invalid A&D expected device ID");
  if (options.device && expected !== void 0 && options.device.id !== expected) throw new TypeError("A&D device identity mismatch");
  if (typeof onMeasurement !== "function") throw new TypeError("A&D measurement callback required");
  const copy = (v) => {
    if (v.byteLength > 512) throw new RangeError("A&D characteristic exceeds local bound");
    return new Uint8Array(v.buffer, v.byteOffset, v.byteLength).slice();
  };
  const profile = {
    ...base,
    decode(data, time, feature) {
      const rawBytes = copy(data);
      return { ...base.decode(data, time, feature), rawBytes };
    },
    ...base.feature ? { feature: { characteristic: base.feature.characteristic, decode(data) {
      const rawBytes = copy(data);
      return { ...base.feature.decode(data), rawBytes };
    } } } : {}
  };
  const original = options.bluetooth ?? (typeof navigator === "undefined" ? void 0 : navigator.bluetooth);
  if (!options.device && !options.bluetooth && globalThis.isSecureContext !== true) throw new Error("A&D BLE requires a secure browser or explicit transport");
  const bluetooth = original ? { requestDevice: async (input) => {
    const device = await original.requestDevice(input);
    if (expected !== void 0 && device.id !== expected) throw new TypeError("A&D device identity mismatch");
    return device;
  } } : void 0;
  const transport = options.transport ?? options.bluetooth?.transport ?? options.device?.transport;
  const connection = await connectStandardBle({ ...options, transport, bluetooth, profiles: [profile], onMeasurement: (reading) => onMeasurement({ ...reading, model }) });
  return { model, source: connection.source, deviceName: connection.deviceName, feature: connection.features[profile.id], get closed() {
    return connection.closed;
  }, readAttribute: (uuid) => connection.readAttribute(profile.id, uuid), close: () => connection.close() };
}

// src/integrations/and-medical/device.ts
import { callbackDevice } from "../api/local.js";
function andMedicalDevice(model, bounds = {}) {
  const selected = getAndMedicalModel(model);
  const routes = { [selected.metric]: { select: (reading) => reading.measurement } };
  return callbackDevice({
    id: "and-medical:" + model,
    transport: "bluetooth",
    ...bounds,
    routes,
    connect: (input, events, signal) => connectAndMedical(model, { ...input, signal, onMeasurement: events.push, onError: events.fail, onDisconnect: () => events.fail() }),
    retainedBytes: (reading) => 4096 + reading.measurement.rawBytes.buffer.byteLength
  });
}
export {
  andMedicalDevice,
  connectAndMedical,
  getAndMedicalModel
};
