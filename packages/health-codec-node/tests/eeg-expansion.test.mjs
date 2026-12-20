import test from "node:test";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import {
  brainFlowProfiles,
  brainFlowProfileDevice,
  bindBrainFlowProfile,
  groupBrainFlowProfileBatch,
} from "../src/profiles.mjs";
import {
  ids,
  audit,
  source,
  descriptors,
  fakeSession,
} from "./fixtures/eeg-expansion.mjs";
function board(id, options = {}, mutate) {
  const f = fakeSession(id, mutate),
    definition = brainFlowProfileDevice(id, {
      ...options,
      createSession: f.createSession,
    }),
    head = createHealthApi({ head: definition }).device("head");
  return { ...f, head };
}
const setup = {
  libraryPath: "fixture-only",
  source,
  params: { serial_port: "explicit-test-port" },
};
test("four models bind five actual5.23 metadata presets without SDK imports at registration", () => {
  assert.equal(Object.keys(brainFlowProfiles).length, 42);
  assert.equal(audit.acquisitionStarted, false);
  for (const id of ids) {
    const bound = bindBrainFlowProfile(id, descriptors(id));
    assert.equal(bound.boardId, brainFlowProfiles[id].boardId);
    assert(Object.isFrozen(brainFlowProfiles[id]));
    assert.equal(brainFlowProfiles[id].minimumLibraryVersion, "5.23.0");
  }
});
test("IronBCI32 EEG,EMG,ECG are alternate views of the same32 native rows with raw counter/time/marker retained", async () => {
  const f = board("ironbci-32");
  await f.head.start(setup);
  const r = await f.head.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.channels.length, 35);
  assert.equal(r.data.eeg.channels.length, 32);
  assert.equal(r.data.eeg.sampleRateHz, 512);
  const grouped = groupBrainFlowProfileBatch(r.raw, f.head.api.profile());
  assert.strictEqual(
    grouped.data.ecg.channels[0].values,
    grouped.data.emg.channels[0].values,
  );
  assert.strictEqual(
    grouped.data.eeg.channels[31].values,
    r.raw.channels[32].values,
  );
  assert.equal(r.raw.channels[0].unit, "unknown");
  assert.equal(r.raw.channels[34].key, "row:34");
  await f.head.disconnect();
});
test("Knight exposes eight EEG rows and both lead-off/status rows remain raw", async () => {
  const f = board("neuropawn-knight");
  await f.head.start(setup);
  const r = await f.head.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.raw.channels.length, 13);
  assert.equal(r.data.eeg.channels.length, 8);
  assert.equal(r.data.eeg.sampleRateHz, 125);
  assert.equal(r.raw.channels[9].values[0], 9);
  assert.equal(r.raw.channels[10].values[0], 10);
  assert(!f.head.capabilities().read.includes("accelerometer"));
  await f.head.disconnect();
});
test("Knight IMU derives three axes per field position,keeps unknown units and shares Float64 storage with full raw", async () => {
  const f = board("neuropawn-knight-imu");
  await f.head.start(setup);
  const r = await f.head.getAccelerometer();
  assert.equal(r.status, "ok");
  const g = groupBrainFlowProfileBatch(r.raw, f.head.api.profile());
  for (const [metric, start] of [
    ["accelerometer", 11],
    ["gyroscope", 14],
    ["magnetometer", 17],
  ]) {
    assert.deepEqual(
      g.data[metric].channels.map((c) => c.key),
      [start, start + 1, start + 2].map((n) => `row:${n}`),
    );
    assert.equal(g.data[metric].channels[0].unit, "unknown");
    assert(g.data[metric].channels[0].values instanceof Float64Array);
    assert.strictEqual(
      g.data[metric].channels[0].values,
      r.raw.channels[start].values,
    );
  }
  assert.equal(r.raw.channels.length, 22);
  assert.equal(r.raw.channels[9].values[0], 9);
  await f.head.disconnect();
});
test("motion follows reordered descriptor fields instead of guessed absolute rows;unknown layouts and reserved rows fail", () => {
  const ds = descriptors("neuropawn-knight-imu"),
    d = ds[0];
  d.metadata.description.other_channels.reverse();
  const b = bindBrainFlowProfile("neuropawn-knight-imu", ds);
  assert.deepEqual(b.metrics.accelerometer.channels, [
    "row:17",
    "row:16",
    "row:15",
  ]);
  for (const mutate of [
    (d) => d.metadata.description.other_channels.pop(),
    (d) => (d.metadata.description.other_channels[2] = d.metadata.timestampRow),
    (d) => (d.metadata.description.other_channels[3] = 999),
    (d) =>
      (d.metadata.description.other_channels[2] =
        d.metadata.description.other_channels[1]),
  ]) {
    const invalid = descriptors("neuropawn-knight-imu");
    mutate(invalid[0]);
    assert.throws(() => bindBrainFlowProfile("neuropawn-knight-imu", invalid));
  }
});
test("serial discovery cannot bypass an explicit port;ignored gain and irrelevant identity fields fail before native process creation", async () => {
  for (const id of ids.filter((id) => id !== "biolistener"))
    for (const params of [
      {},
      { mac_address: "not-a-port" },
      { serial_port: "port", other_info: '{"gain":6}' },
      { serial_port: "port", mac_address: "ignored" },
    ]) {
      const f = board(id),
        r = await f.head.setup({ ...setup, params, allowDiscovery: true });
      assert.equal(r.status, "source-error");
      assert.equal(f.inputs.length, 0);
    }
});
test("BioListener requires explicit first-inbound acceptance and numeric local bind/port;host address never claims hardware selection", async () => {
  const valid = {
    libraryPath: "fixture",
    source,
    allowDiscovery: true,
    params: { ip_address: "127.0.0.1", ip_port: 23456, timeout: 2 },
  };
  for (const change of [
    (v) => delete v.allowDiscovery,
    (v) => (v.params = {}),
    (v) => (v.params.ip_address = "localhost"),
    (v) => (v.params.ip_address = "999.0.0.1"),
    (v) => (v.params.ip_address = "127.00.0.1"),
    (v) => (v.params.ip_port = 65535),
    (v) => (v.params.ip_port = 0),
    (v) => (v.params.mac_address = "ignored"),
    (v) => (v.params.timeout = 1),
  ]) {
    const input = structuredClone(valid);
    change(input);
    const f = board("biolistener");
    assert.equal((await f.head.setup(input)).status, "source-error");
    assert.equal(f.inputs.length, 0);
  }
  const f = board("biolistener");
  await f.head.start(valid);
  assert.equal(f.inputs[0].params.ip_address, "127.0.0.1");
  assert.deepEqual(f.inputs[0].presets, [0, 1]);
  await f.head.disconnect();
});
test("BioListener default and auxiliary native rings retain independent500/50Hz clocks and unselected battery/status data", async () => {
  const f = board("biolistener");
  await f.head.start({
    ...setup,
    allowDiscovery: true,
    params: { ip_address: "0.0.0.0", ip_port: 12000 },
  });
  const eeg = await f.head.getEeg(),
    motion = await f.head.getAccelerometer(),
    temperature = await f.head.getTemperature();
  assert.equal(eeg.data.eeg.sampleRateHz, 500);
  assert.equal(motion.data.accelerometer.sampleRateHz, 50);
  assert.equal(temperature.data.temperature.sampleRateHz, 50);
  assert.notEqual(eeg.raw.clockId, motion.raw.clockId);
  assert.deepEqual(f.calls, [0, 1, 1]);
  assert.equal(motion.raw.channels[8].key, "row:8");
  assert.equal(temperature.data.temperature.channels[0].key, "row:7");
  assert(!f.head.capabilities().read.includes("heartRate"));
  await f.head.disconnect();
});
test("selected BioListener auxiliary getters open only that preset;idle/yielded frames cause no extra drain", async () => {
  const f = board("biolistener", { metrics: ["gyroscope"] });
  await f.head.start({
    ...setup,
    allowDiscovery: true,
    params: { ip_address: "127.0.0.1", ip_port: 12000 },
  });
  assert.deepEqual(f.inputs[0].presets, [1]);
  assert.equal(f.calls.length, 0);
  await f.head.getGyroscope();
  await delay(20);
  assert.deepEqual(f.calls, [1]);
  await f.head.disconnect();
});
test("playback never opens a live serial/listener route;each selected preset requires its own file and host model/version pins survive", async () => {
  for (const id of ids) {
    const f = board(id);
    await f.head
      .start({
        ...setup,
        playback: true,
        params: {
          file: "synthetic.tsv",
          ...(id === "biolistener" ? { file_aux: "synthetic-aux.tsv" } : {}),
        },
        minimumLibraryVersion: "5.23.1",
      })
      .catch(() => {});
    assert.equal(f.inputs[0].boardId, -3);
    assert.equal(
      f.inputs[0].params.master_board,
      brainFlowProfiles[id].boardId,
    );
    assert.equal(f.inputs[0].minimumLibraryVersion, "5.23.1");
    assert(f.session.closed);
  }
  const missing = board("biolistener");
  assert.equal(
    (
      await missing.head.setup({
        ...setup,
        playback: true,
        params: { file: "one.tsv" },
      })
    ).status,
    "source-error",
  );
  assert.equal(missing.inputs.length, 0);
});
test("wrong model,SDK floor,preset or row metadata closes before any common getter pulls", async () => {
  for (const mutate of [
    (ds) => (ds[0].metadata.metadataBoard = 65),
    (ds) => (ds[0].metadata.libraryVersion = "5.19.0"),
    (ds) => (ds[0].metadata.preset = 2),
    (ds) => (ds[0].metadata.description.eeg_channels = [999]),
  ]) {
    const f = board("neuropawn-knight", {}, mutate);
    assert.equal((await f.head.setup(setup)).status, "source-error");
    assert(f.session.closed);
    assert.equal(f.calls.length, 0);
  }
});
test("native marker tools and common setup/cleanup remain the same without new model-specific server paths", async () => {
  const f = board("ironbci-32", { metrics: ["emg"] });
  await f.head.start(setup);
  assert.deepEqual(await f.head.api.connection().insertMarker(7, 0), {
    inserted: true,
  });
  assert.equal(f.head.api.profile().profileId, "ironbci-32");
  await f.head.disconnect();
  assert.equal(f.head.api.lastCloseResult.forced, false);
});
