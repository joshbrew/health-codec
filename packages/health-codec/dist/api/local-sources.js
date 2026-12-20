// src/api/local-sources.ts
import { standardBleDevice } from "./local-standard-ble.js";
import { profileBleDevice } from "./local-profile-ble.js";
import { profileSerialDevice } from "./local-profile-serial.js";

// src/integrations/polar/bluetooth-device.ts
import { callbackDevice } from "./callback.js";
import { connectPolar } from "../local/polar/index.js";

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

// src/integrations/wear-os/device.ts
import { pullDevice } from "./pull.js";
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
  polarDevice,
  polarPpiDevice,
  profileBleDevice,
  profileSerialDevice,
  standardBleDevice,
  wearDevice
};
