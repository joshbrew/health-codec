// src/api/local-profile-serial.ts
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

// src/api/local-profile.ts
function profilePacketBytes({ packet }) {
  return allocationBytes([packet.raw.buffer, ...Object.values(packet.samples ?? {}).map((value) => value.buffer)], 4096);
}

// src/api/local-profile-serial.ts
import { getDeviceProfile } from "../local/devices/profiles.js";
import { connectDeviceSerial } from "../local/devices/worker-client.js";
function profileSerialDevice(profileId, metrics, options = {}) {
  const profile = getDeviceProfile(profileId);
  if (!profile.serial || !Array.isArray(metrics) || !metrics.length || new Set(metrics).size !== metrics.length || metrics.some((m) => !Object.hasOwn(healthGetters, m)))
    throw new TypeError("Declare serial profile and unique metric labels");
  const { startOnSetup = false, ...bounds } = options;
  if (typeof startOnSetup !== "boolean") throw new TypeError("Invalid start policy");
  const routes = Object.fromEntries(
    metrics.map((metric) => [
      metric,
      {
        select: (reading) => (metric === "events" ? reading.packet.kind !== "samples" : reading.packet.kind === "samples") ? reading : void 0
      }
    ])
  );
  return callbackDevice({
    id: profileId,
    transport: "serial",
    ...bounds,
    routes,
    async connect(input, events, signal) {
      const connection = await connectDeviceSerial({
        ...input,
        profile: profileId,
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
    retainedBytes: profilePacketBytes
  });
}
export {
  profileSerialDevice
};
