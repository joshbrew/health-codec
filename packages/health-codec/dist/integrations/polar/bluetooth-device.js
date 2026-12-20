// src/integrations/polar/bluetooth-device.ts
import { callbackDevice } from "../../api/callback.js";
import { connectPolar } from "../../local/polar/index.js";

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
var allocationBytes = (buffers, overhead = 1024) => [...new Set(buffers)].reduce((sum, b) => sum + b.byteLength, overhead);
var signalBytes = (batch) => allocationBytes(batch.channels.map((c) => c.values.buffer));
function metricKeys(mapping) {
  const keys = Object.keys(mapping);
  if (!keys.length || keys.some((key) => !Object.hasOwn(healthGetters, key)))
    throw new TypeError("Declare supported metric routes");
  return keys;
}

// src/integrations/polar/bluetooth-device.ts
function polarDevice(config, bounds = {}) {
  const keys = metricKeys(config);
  const selected = {
    ...config
  };
  for (const metric of keys) {
    if (![
      "ecg",
      "ppg",
      "accelerometer",
      "gyroscope",
      "magnetometer",
      "pressure",
      "temperature"
    ].includes(metric))
      throw new TypeError("Unsupported Polar metric");
    const settings = selected[metric];
    if (!settings || settings.measurement !== metric && !(metric === "temperature" && settings.measurement === "skinTemperature"))
      throw new TypeError("Polar metric/settings mismatch");
    selected[metric] = Object.freeze({ ...settings });
  }
  const routes = Object.fromEntries(
    keys.map((metric) => [
      metric,
      {
        select: (block) => block.polar.measurement === selected[metric].measurement ? block : void 0,
        start: (c) => c.start(selected[metric]),
        stop: (c) => c.stop(selected[metric].measurement)
      }
    ])
  );
  return callbackDevice({
    id: "polar-pmd",
    transport: "bluetooth",
    ...bounds,
    bufferWhileIdle: false,
    connect: (input, events, signal) => connectPolar({
      ...input,
      signal,
      onBlock: events.push,
      onError: events.fail,
      onDisconnect: () => events.fail()
    }),
    retainedBytes: signalBytes,
    routes
  });
}
function polarPpiDevice(bounds = {}) {
  return callbackDevice({
    id: "polar-ppi",
    transport: "bluetooth",
    ...bounds,
    bufferWhileIdle: false,
    connect: (input, events, signal) => connectPolar({
      ...input,
      signal,
      onBlock: () => {
      },
      onPpi: events.push,
      onError: events.fail,
      onDisconnect: () => events.fail()
    }),
    retainedBytes: (block) => allocationBytes(
      [
        block.heartRateBpm.buffer,
        block.intervalMs.buffer,
        block.errorEstimateMs.buffer,
        block.flags.buffer,
        block.blocker.buffer,
        block.skinContactStatus.buffer,
        block.skinContactSupported.buffer
      ],
      1024 + block.sampleCount * 16
    ),
    routes: {
      heartRate: {
        select: (block) => block,
        start: (c) => c.startPpi(),
        stop: (c) => c.stopPpi()
      }
    }
  });
}
export {
  polarDevice,
  polarPpiDevice
};
