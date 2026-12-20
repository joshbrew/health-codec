import { createHealthApi } from "health-codec/api";
import {
  brainAccessSdkDevice,
  createBrainAccessSdk,
  inspectBrainAccessRuntime,
  inspectBrainAccessDevice,
  discoverBrainAccessSdk,
  type BrainAccessNativeOptions,
} from "health-codec-node/brainaccess/sdk";
declare const options: BrainAccessNativeOptions;
async function hints() {
  const c = createBrainAccessSdk(options);
  const ready = await c.ready;
  const serial: bigint = ready.metadata.deviceInfo.serialNumber;
  const b = createHealthApi({
    b: brainAccessSdkDevice({ eeg: [1], accelerometer: true }, options),
  }).device("b");
  await b.start({});
  const data = await b.getEeg();
  if (data.status === "ok") {
    const value: Float32Array | Float64Array = data.data.eeg.channels[0].values;
    void value;
  }
  const status = await b.api.connection().getStatus();
  const time: bigint = status.receivedTimeNs;
  const battery = await c.getBattery();
  const state: "callback-observed" | "cached-before-any-update" =
    battery.freshness;
  const anno = await c.getAnnotations();
  const index: bigint = anno.records[0].sampleNumber;
  const cfg = await c.getCoreConfig();
  const size: bigint = cfg.logBufferSize;
  const log = await c.readLog({ maxBytes: 128 });
  const bytes: Uint8Array = log.bytes;
  const probe = await inspectBrainAccessDevice({
    pythonExecutable: options.pythonExecutable,
    libraryPath: options.libraryPath,
    deviceName: options.deviceName,
  });
  const probedSerial: bigint = probe.deviceInfo.serialNumber;
  void probedSerial;
  const queueLimit: 16 = c.stats().maxPendingOperations;
  void queueLimit;
  const runtimeOptions = {
    pythonExecutable: options.pythonExecutable,
    libraryPath: options.libraryPath,
  };
  const runtime = await inspectBrainAccessRuntime(runtimeOptions);
  const bits: 64 = runtime.sizeTBits;
  const found = await discoverBrainAccessSdk(runtimeOptions);
  const raw: Uint8Array = found.devices[0].name.bytes;
  // @ts-expect-error Native serial must not pass through Number.
  createBrainAccessSdk({ ...options, expectedSerial: 7 });
  // @ts-expect-error No arbitrary log paths in request arguments.
  await c.readLog({ path: "other" });
  // @ts-expect-error Live rate changes would invalidate the static typed row map.
  await c.setSampleRate(500);
  const granted = createBrainAccessSdk({
    ...options,
    controls: ["annotate", "charging", "stream"],
  });
  const receipt = await granted.pause();
  const episode: number = receipt.episode;
  await granted.resume();
  await granted.annotate("marker");
  const settings = await granted.setChargingSettings({
    enabledOnWhileCharging: true,
    sleepTimeoutMinutes: 200,
  });
  const exact: boolean = settings.matchesRequested;
  // @ts-expect-error Clear not granted.
  await granted.clearAnnotations();
  const readonlySession = createBrainAccessSdk({ ...options, controls: [] });
  // @ts-expect-error Runtime and hints omit ungranted controls.
  await readonlySession.pause();
  // @ts-expect-error Charging requires its explicit grant.
  await readonlySession.setChargingSettings({
    enabledOnWhileCharging: true,
    sleepTimeoutMinutes: 20,
  });
  const typedBoard = createHealthApi({
    b: brainAccessSdkDevice({ eeg: [1] }, { ...options, controls: ["stream"] }),
  }).device("b");
  await typedBoard.api.connection().resume();
  // @ts-expect-error Concrete common connection keeps grant-specific hints.
  await typedBoard.api.connection().annotate("no");
  // @ts-expect-error Dynamic option lists need narrowing before using optional controls.
  await c.annotate("maybe");
  const unsigned: number = (await c.getChargingSettings()).sleepTimeoutMinutes;
  void [episode, exact, unsigned];
  // @ts-expect-error Unselected generic getter is absent from this concrete handle.
  await b.getGyroscope();
  void [serial, time, state, index, size, bytes, bits, raw];
}
void hints;
