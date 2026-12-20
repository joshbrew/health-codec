import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  decodeBertecDeviceInfo,
  decodeBertecFrames,
  validateBertecMetadata,
  bertecSourceDevice,
  bertecProfile,
} from "../dist/local/bertec.js";
import { reference, source, metadataInput } from "./fixtures/bertec.mjs";
const bytes = (v) => new Uint8Array(Buffer.from(v, "base64"));
const metadata = () => ({
  ...metadataInput(),
  devices: reference.infos.map((v, index) =>
    decodeBertecDeviceInfo(bytes(v), { profile: bertecProfile, index }),
  ),
});
test("Bertec metadata requires every promised native setting and bounded native control fields", () => {
  for (const key of [
    "averaging",
    "lowpassFiltering",
    "autozeroEnabled",
    "computedChannelsFlags",
    "maxBufferedFrames",
  ]) {
    const m = metadata();
    delete m.settings[key];
    assert.throws(
      () => validateBertecMetadata(m, ["FIX-A", "FIX-B"]),
      (e) => e.code === "format",
    );
  }
  for (const change of [
    (m) => (m.control.syncPinMode = 2 ** 32),
    (m) => (m.control.deviceFilterBitmask = -1),
    (m) => (m.control.internalClockFrequency = NaN),
    (m) => (m.settings.maxBufferedFrames = 2 ** 40),
  ]) {
    const m = metadata();
    change(m);
    assert.throws(
      () => validateBertecMetadata(m, ["FIX-A", "FIX-B"]),
      (e) => e.code === "format",
    );
  }
});
test("4096 structural Bertec batches retain native references and demand-only reads through iterator return", async () => {
  const m = metadata(),
    packet = decodeBertecFrames(bytes(reference.batch), m);
  let reads = 0,
    closes = 0;
  const c = {
    source,
    get closed() {
      return closes > 0;
    },
    metadata: () => m,
    async read() {
      return { source, receivedTimeMs: 0, sequence: reads++, packet };
    },
    command: async () => 0,
    async close() {
      closes++;
      return {
        forced: false,
        handleClosed: true,
        streamStopped: true,
        acquisitionStopped: true,
      };
    },
  };
  const d = createHealthApi({
    plate: bertecSourceDevice(
      { profile: true, force: [{ serial: "FIX-A", channel: 0, unit: "N" }] },
      { source, serialNumbers: ["FIX-A", "FIX-B"], connect: () => c },
    ),
  }).device("plate");
  try {
    await d.start({});
    await d.getProfile();
    assert.equal(reads, 0);
    let count = 0;
    for await (const r of d.stream("force")) {
      assert.equal(r.status, "ok");
      assert.equal(r.raw.packet, packet);
      assert.equal(
        r.data.force.channels[0].values,
        packet.devices[0].channels[0].values,
      );
      assert.equal(
        r.data.force.channels[0].timestamps,
        packet.devices[0].timestamps,
      );
      assert.equal(r.data.force.channels[0].timestamps[0], 0xffffffffffffffffn);
      assert.ok(Object.is(r.data.force.channels[0].values[0], -0));
      if (++count === 4096) break;
    }
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(reads, 4096);
    assert.equal(closes, 0);
  } finally {
    await d.disconnect();
  }
  assert.equal(closes, 1);
});
