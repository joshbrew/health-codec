import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHealthApi } from "health-codec/api";
import {
  brainFlowProfiles,
  brainFlowProfileDevice,
  bindBrainFlowProfile,
  groupBrainFlowProfileBatch,
} from "../src/profiles.mjs";
const fixture = JSON.parse(
  readFileSync(
    new URL(
      "./fixtures/extended-medical/brainflow-5.23.0.json",
      import.meta.url,
    ),
  ),
);
const expected = {
  "oymotion-gforce-pro": [16, 8, 0, 500, 11],
  "oymotion-gforce-dual": [19, 2, 0, 500, 5],
  enophone: [37, 4, 0, 250, 7],
  "synchroni-trio": [58, 2, 1, 250, 6],
  "synchroni-octo": [59, 7, 1, 250, 11],
  "synchroni-ob5000max": [60, 8, 0, 250, 11],
  "synchroni-neo": [61, 8, 0, 250, 11],
  "synchroni-uno": [62, 1, 0, 250, 4],
  "synchroni-ob3000": [63, 23, 1, 500, 27],
};
const source = {
  targetUserId: "fixture-only",
  connectionId: "extended-medical",
  deviceId: "synthetic",
  transport: "file",
};
function fake(id, mutate = () => {}) {
  const spec = brainFlowProfiles[id],
    description = structuredClone(fixture.boards[spec.boardId][0]);
  const descriptor = {
    id: "brainflow:0",
    kind: "brainflow",
    name: description.name,
    sampleRateHz: description.sampling_rate,
    clockId: "vendor-clock",
    channels: Array.from({ length: description.num_rows }, (_, row) => ({
      key: `row:${row}`,
      unit: "unknown",
    })),
    metadata: {
      boardId: spec.boardId,
      metadataBoard: spec.boardId,
      preset: 0,
      timestampRow: description.timestamp_channel,
      libraryVersion: "5.23.0",
      description,
    },
  };
  mutate(descriptor);
  let closes = 0,
    reads = 0;
  const inputs = [];
  const batch = {
    source,
    streamId: "brainflow:0",
    clockId: descriptor.clockId,
    sequence: 0,
    sampleRateHz: descriptor.sampleRateHz,
    timestamps: Float64Array.of(1700000000, 1700000000),
    channels: descriptor.channels.map((c, i) => ({
      ...c,
      values: Float64Array.of(i, -i),
    })),
    native: {
      capacitySamples: 64,
      bufferedSamples: 0,
      atCapacity: false,
      droppedSamples: null,
    },
  };
  const session = {
    ready: Promise.resolve({ descriptors: [descriptor] }),
    async read(preset) {
      assert.equal(preset, 0);
      reads++;
      return batch;
    },
    async close() {
      closes++;
      return { forced: false };
    },
  };
  return {
    descriptor,
    batch,
    session,
    inputs,
    createSession(o) {
      inputs.push(o);
      return session;
    },
    get closes() {
      return closes;
    },
    get reads() {
      return reads;
    },
  };
}
function setup(id) {
  return {
    source,
    libraryPath: "fixture",
    ...(id.startsWith("oymotion-")
      ? { allowDiscovery: true }
      : { params: { mac_address: "explicit-vendor-identifier" } }),
  };
}
for (const [id, [board, channels, ecg, rate, rows]] of Object.entries(expected))
  test(`${id}: model-specific getters keep native codes, duplicate times, all rows, and shared arrays`, async () => {
    const f = fake(id),
      device = createHealthApi({
        device: brainFlowProfileDevice(id, { createSession: f.createSession }),
      }).device("device");
    assert.equal((await device.setup(setup(id))).status, "ready");
    assert.equal(f.inputs[0].boardId, board);
    assert.equal(f.inputs[0].minimumLibraryVersion, "5.23.0");
    assert.deepEqual(f.inputs[0].presets, [0]);
    assert.equal(f.reads, 0);
    const metric = id.startsWith("oymotion-") ? "emg" : "eeg",
      result = await device.read(metric);
    assert.equal(result.status, "ok");
    assert.equal(result.data[metric].channels.length, channels);
    assert.equal(result.raw.channels.length, rows);
    assert.equal(result.data[metric].sampleRateHz, rate);
    assert.strictEqual(result.raw, f.batch);
    assert.strictEqual(result.data[metric].timestamps, f.batch.timestamps);
    assert.strictEqual(
      result.data[metric].channels[0].values,
      f.batch.channels[1].values,
    );
    assert.equal(result.data[metric].channels[0].unit, "unknown");
    assert.equal(result.raw.native.droppedSamples, null);
    const group = groupBrainFlowProfileBatch(result.raw, device.api.profile());
    if (ecg) {
      assert.equal(group.data.ecg.channels.length, ecg);
      assert.notEqual(
        group.data.ecg.channels[0].key,
        group.data.eeg.channels[0].key,
      );
      assert.strictEqual(group.data.ecg.timestamps, group.data.eeg.timestamps);
    } else assert.equal(group.data.ecg, undefined);
    await device.disconnect();
    assert.equal(f.closes, 1);
  });
test("gForce ignored identity selectors never imply targeted hardware selection, even when discovery is enabled", async () => {
  for (const id of ["oymotion-gforce-pro", "oymotion-gforce-dual"])
    for (const field of [
      "mac_address",
      "serial_number",
      "serial_port",
      "ip_address",
    ]) {
      const f = fake(id),
        device = createHealthApi({
          d: brainFlowProfileDevice(id, { createSession: f.createSession }),
        }).device("d");
      assert.notEqual(
        (
          await device.setup({
            ...setup(id),
            params: { [field]: "not-supported" },
          })
        ).status,
        "ready",
      );
      assert.equal(f.inputs.length, 0);
    }
  for (const id of ["oymotion-gforce-pro", "oymotion-gforce-dual"]) {
    const f = fake(id),
      device = createHealthApi({
        d: brainFlowProfileDevice(id, { createSession: f.createSession }),
      }).device("d");
    assert.notEqual(
      (await device.setup({ source, libraryPath: "fixture" })).status,
      "ready",
    );
    assert.equal(f.inputs.length, 0);
  }
});
test("addressed Bluetooth profiles require their actual selector before creating any native process", async () => {
  for (const id of Object.keys(expected).filter(
    (id) => !id.startsWith("oymotion-"),
  ))
    for (const params of [
      undefined,
      { serial_number: "ignored" },
      { mac_address: " " },
    ]) {
      const f = fake(id),
        device = createHealthApi({
          d: brainFlowProfileDevice(id, { createSession: f.createSession }),
        }).device("d");
      assert.notEqual(
        (
          await device.setup({
            source,
            libraryPath: "fixture",
            allowDiscovery: true,
            params,
          })
        ).status,
        "ready",
      );
      assert.equal(f.inputs.length, 0);
    }
});
test("SDK floors, model identity, missing ECG and overlapping structural rows fail binding and close the session", async () => {
  for (const mutate of [
    (d) => (d.metadata.libraryVersion = "5.22.0"),
    (d) => (d.metadata.metadataBoard = 59),
    (d) => delete d.metadata.description.ecg_channels,
    (d) => (d.metadata.description.ecg_channels = [d.metadata.timestampRow]),
    (d) => (d.sampleRateHz = 500),
  ]) {
    const f = fake("synchroni-trio", mutate),
      device = createHealthApi({
        d: brainFlowProfileDevice("synchroni-trio", {
          createSession: f.createSession,
        }),
      }).device("d");
    assert.notEqual(
      (await device.setup(setup("synchroni-trio"))).status,
      "ready",
    );
    assert.equal(f.closes, 1);
  }
});
test("same EEG count does not merge Synchroni models, and unoffered metrics are rejected at construction", () => {
  const f = fake("synchroni-ob5000max");
  assert.throws(() => bindBrainFlowProfile("synchroni-neo", [f.descriptor]));
  assert.throws(() =>
    brainFlowProfileDevice("synchroni-uno", { metrics: ["ecg"] }),
  );
  assert.throws(() =>
    brainFlowProfileDevice("oymotion-gforce-pro", {
      metrics: ["accelerometer"],
    }),
  );
  assert.throws(() => brainFlowProfileDevice("enophone", { metrics: ["ppg"] }));
});
test("each profile can select explicit synthetic playback without native discovery or a Bluetooth identifier", async () => {
  for (const id of Object.keys(expected)) {
    const f = fake(id),
      device = createHealthApi({
        d: brainFlowProfileDevice(id, { createSession: f.createSession }),
      }).device("d");
    assert.equal(
      (
        await device.setup({
          source,
          libraryPath: "fixture",
          playback: true,
          params: { file: "host-synthetic.tsv" },
        })
      ).status,
      "ready",
    );
    assert.equal(f.inputs[0].boardId, -3);
    assert.equal(f.inputs[0].params.master_board, expected[id][0]);
    await device.disconnect();
  }
});
