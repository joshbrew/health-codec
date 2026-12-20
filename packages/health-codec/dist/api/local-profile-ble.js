// src/api/local-profile-ble.ts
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
var allocationBytes = (buffers, overhead = 1024) => [...new Set(buffers)].reduce((sum, b) => sum + b.byteLength, overhead);
function metricKeys(mapping) {
  const keys = Object.keys(mapping);
  if (!keys.length || keys.some((key) => !Object.hasOwn(healthGetters, key)))
    throw new TypeError("Declare supported metric routes");
  return keys;
}

// src/api/local-profile.ts
function profilePacketBytes({ packet }) {
  return allocationBytes([packet.raw.buffer, ...Object.values(packet.samples ?? {}).map((value) => value.buffer)], 4096);
}

// src/api/local-profile-ble.ts
import { connectDeviceBle } from "../local/devices/client.js";
import { getDeviceProfile } from "../local/devices/profiles.js";
function profileBleDevice(profileId, mapping, options = {}) {
  const profile = getDeviceProfile(profileId), keys = metricKeys(mapping), selected = Object.fromEntries(keys.map((key) => [key, [...mapping[key]]]));
  for (const streams of Object.values(selected))
    if (!streams.length || new Set(streams).size !== streams.length || streams.some((stream) => !profile.ble?.streams[stream]))
      throw new TypeError("Metric maps to unknown profile stream");
  const { startOnSetup = false, ...bounds } = options;
  if (typeof startOnSetup !== "boolean") throw new TypeError("Invalid start policy");
  const routes = Object.fromEntries(
    keys.map((metric) => [
      metric,
      {
        select: (reading) => selected[metric].includes(reading.stream) ? reading : void 0
      }
    ])
  );
  return callbackDevice({
    id: profileId,
    transport: "bluetooth",
    ...bounds,
    async connect(input, events, signal) {
      if (Object.values(selected).some((streams) => streams.some((s) => !input.streams.includes(s))))
        throw new TypeError("Metric refers to an unselected native stream");
      const connection = await connectDeviceBle({
        ...input,
        profile,
        signal,
        onReading: events.push,
        onError: events.fail,
        onDisconnect: () => events.fail()
      });
      try {
        if (startOnSetup) await connection.start();
        return connection;
      } catch (error) {
        await connection.close();
        throw error;
      }
    },
    retainedBytes: profilePacketBytes,
    routes
  });
}
export {
  profileBleDevice
};
