// src/api/bridges.ts
import { createBrowserGatewaySession } from "../bridges/browser.js";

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

// src/api/bridges.ts
import { pullDevice } from "./pull.js";
function gatewayDevice(metrics, options = {}) {
  if (!Array.isArray(metrics) || !metrics.length || new Set(metrics).size !== metrics.length || metrics.some((m) => !Object.hasOwn(healthGetters, m))) throw new TypeError("Declare unique gateway metric labels");
  const { preserveRaw, ...poll } = options;
  const route = {
    async read(connection) {
      if (preserveRaw) return connection.readWithRaw();
      const raw = await connection.read();
      return raw === null ? null : { raw };
    },
    select: (batch) => batch.processed ?? batch.raw,
    raw: (batch) => batch.raw
  };
  const routes = Object.fromEntries(metrics.map((metric) => [metric, route]));
  return pullDevice({
    ...poll,
    id: "native-browser-gateway",
    transport: "native",
    connect: createBrowserGatewaySession,
    routes
  });
}
export {
  gatewayDevice
};
