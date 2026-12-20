// src/integrations/wear-os/device.ts
import { pullDevice } from "../../api/local.js";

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

// src/integrations/wear-os/device.ts
function wearDevice(client, mapping, options = {}) {
  const keys = metricKeys(mapping), selected = Object.fromEntries(keys.map((key) => [key, [...mapping[key]]]));
  for (const streams of Object.values(selected))
    if (!streams.length || new Set(streams).size !== streams.length || streams.some((s) => typeof s !== "string" || !s.length))
      throw new TypeError("Declare native Wear stream IDs");
  const routes = Object.fromEntries(
    keys.map((metric) => [
      metric,
      {
        read: (connection) => connection.read(),
        select: (batch) => selected[metric].includes(batch.stream) ? batch : void 0
      }
    ])
  );
  return pullDevice({
    id: "wear",
    transport: "native",
    ...options,
    routes,
    async connect(input, signal) {
      if (Object.values(selected).some((streams) => streams.some((s) => !input.streams.includes(s))))
        throw new TypeError("Metric refers to an unselected Wear stream");
      const controller = new AbortController(), signals = [signal, ...input.signal ? [input.signal] : []];
      const abort = () => controller.abort(signals.find((s) => s.aborted)?.reason);
      for (const s of signals) s.addEventListener("abort", abort, { once: true });
      if (signals.some((s) => s.aborted)) abort();
      const detach = () => {
        for (const s of signals) s.removeEventListener("abort", abort);
      };
      let native;
      try {
        native = await client.start({ ...input, signal: controller.signal });
      } catch (error) {
        detach();
        throw error;
      }
      const connection = Object.assign(native, { close: () => {
        detach();
        return native.stop();
      } });
      if (signal.aborted) {
        await connection.close();
        throw new Error("Wear setup aborted");
      }
      return connection;
    }
  });
}
export {
  wearDevice
};
