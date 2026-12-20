// src/api/local-standard-ble.ts
import { callbackDevice } from "./callback.js";

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/local-utils.ts
function metricKeys(mapping) {
  const keys = Object.keys(mapping);
  if (!keys.length || keys.some((key) => !Object.hasOwn(healthGetters, key)))
    throw new TypeError("Declare supported metric routes");
  return keys;
}

// src/api/local-standard-ble.ts
import { connectStandardBle } from "../local/standard/client.js";
function standardBleDevice(mapping, bounds = {}) {
  const keys = metricKeys(mapping), profiles = keys.map((key) => mapping[key]);
  if (profiles.some((p) => !p || typeof p.decode !== "function") || new Set(profiles.map((p) => p.id)).size !== profiles.length)
    throw new TypeError("Declare unique standard BLE profiles");
  const routes = Object.fromEntries(
    keys.map((metric, index) => [
      metric,
      {
        select: (reading) => reading.profileId === profiles[index].id ? reading : void 0
      }
    ])
  );
  return callbackDevice({
    id: "standard-ble",
    transport: "bluetooth",
    ...bounds,
    connect: (input, events, signal) => connectStandardBle({
      ...input,
      profiles,
      signal,
      onMeasurement: events.push,
      onError: events.fail,
      onDisconnect: () => events.fail()
    }),
    // Existing standard measurements are fixed bounded scalar structures (no retained waveform buffers).
    retainedBytes: () => 4096,
    routes
  });
}
export {
  standardBleDevice
};
