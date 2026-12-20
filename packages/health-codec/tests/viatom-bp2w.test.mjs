import test from "node:test";
import assert from "node:assert/strict";
import * as w from "../dist/local/viatom/bp2w.js";
import * as aggregate from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { bp2Native, bp2Gatt } from "./fixtures/viatom-bp2-native.mjs";
import { bp2Payload } from "./fixtures/viatom-bp2.mjs";
import {
  bp2Stored,
  bp2Files,
  bp2StoredOptions,
} from "./fixtures/viatom-bp2-recordings.mjs";
const profile = { profile: "bp2w-sdk139-rt" },
  stored = (kind) => ({
    ...bp2StoredOptions(kind),
    profile: "bp2w-sdk139-stored",
  }),
  tick = () => new Promise((r) => setTimeout(r, 0));
const peer = (opts) => {
  const p = bp2Native(opts);
  return { ...p, options: { ...p.options, ...profile } };
};
const files = (kind = "ecg", opts) => {
  const p = bp2Files(kind, opts);
  return { ...p, options: { ...p.options, ...profile } };
};
test("isolated and aggregate entries expose one native error/factory identity", () => {
  assert.strictEqual(w.ViatomError, aggregate.ViatomError);
  assert.strictEqual(w.createViatomBp2w, aggregate.createViatomBp2w);
  assert.equal(
    w.viatomBp2wGatt.service.toLowerCase(),
    "14839ac4-7d7e-415c-9a42-167340cf2339",
  );
});
test("all realtime branches preserve raw parameter words and BP2W profile without display-marker replacement", () => {
  for (const type of [0, 1, 2, 3, 254]) {
    const b = bp2Payload({ type }),
      r = w.decodeViatomBp2wLive(b, profile);
    assert.equal(r.profile, profile.profile);
    assert.equal(r.wave.values.at(-1), 32767);
    assert.equal(r.wave.sdkZeroMarker.at(-1), 1);
    assert.deepEqual(r.raw, b);
    assert.equal(r.parameter.type, type);
    assert.equal(
      r.wave.documentedSampleRateHz,
      type === 2 || type === 3 ? 250 : null,
    );
  }
  assert.throws(() =>
    w.decodeViatomBp2wLive(bp2Payload(), { profile: "bp2-sdk139-rt" }),
  );
});
test("configuration sound/averaging selectors cover all byte values without losing unknown bits or extensions", () => {
  for (let n = 0; n < 256; n++) {
    const b = new Uint8Array(40);
    b.fill(0xa5);
    b[24] = n;
    b[25] = n;
    const r = w.decodeViatomBp2wConfig(b);
    assert.equal(r.soundFlagsRaw, n);
    assert.equal(r.soundOn, !!(n & 1));
    assert.equal(r.averageModeRaw, n);
    assert.equal(r.averageIntervalSeconds, [null, 30, 60, 90, 120][n] ?? null);
    assert.equal(
      r.averageMode,
      n === 0 ? "single" : n <= 4 ? "average-3" : null,
    );
    assert.deepEqual(r.raw, b);
    b[24] = 0;
    assert.equal(r.raw[24], n);
  }
  for (const n of [0, 24, 25, 26, 27, 35])
    assert.throws(() => w.decodeViatomBp2wConfig(new Uint8Array(n)));
});
test("selected native setup sends only INFO;all data/config/status reads are demand-driven", async () => {
  const p = peer(),
    c = w.createViatomBp2w(p.options);
  await c.ready;
  assert.deepEqual(
    p.calls.map((b) => b[1]),
    [225],
  );
  const m = c.metadata();
  assert.equal(m.info.family, "bp2w");
  assert.equal(m.profile, profile.profile);
  assert.equal(m.automaticPolling, false);
  const r = await c.read();
  assert.equal(r.frame.family, "bp2w");
  assert.equal(r.data.parameter.kind, "ecg-measuring");
  assert.equal(r.clockBasis, "host-receipt");
  assert.equal((await c.getStatus()).kind, "bp2w-status");
  const cfg = await c.getConfig();
  assert.equal(cfg.frame.command, 0);
  assert.equal(cfg.data.raw.length, 40);
  assert.equal(cfg.data.averageMode, null);
  assert.deepEqual(
    p.calls.map((b) => b[1]),
    [225, 8, 6, 0],
  );
  assert.equal((await c.close()).nativeAcquisitionStopped, false);
});
test("native identity/firmware pins remain immutable and reject the wrong device", async () => {
  const p = peer(),
    d = w.viatomBp2wDevice({ profile: true }, p.options);
  p.options.expectedInfo.serial = "changed";
  const handle = createHealthApi({ d }).device("d");
  await handle.start({ source: { targetUserId: "other" } });
  assert.equal(
    (await handle.getProfile()).data.profile.info.serial,
    "SYNTHETIC",
  );
  await handle.disconnect();
  const bad = peer();
  bad.options.expectedInfo.firmware[0]++;
  const c = w.createViatomBp2w(bad.options);
  await assert.rejects(c.ready);
  await c.close();
  assert.equal(bad.state.closeCalls, 1);
});
test("main BP2 and isolated BP2W entries fence a shared native link instead of stealing ownership", async () => {
  const p = peer(),
    c = w.createViatomBp2w(p.options);
  await c.ready;
  const other = aggregate.createViatomBp2({
    ...p.options,
    profile: "bp2-sdk139-rt",
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(p.state.closeCalls, 0);
  await c.close();
  assert.equal(p.state.closeCalls, 1);
});
test("browser/Capacitor structural facade follows the selected GATT route and closes the device", async () => {
  const p = bp2Gatt(w.viatomBp2wGatt),
    c = w.createViatomBp2w({ ...p.options, ...profile });
  await c.ready;
  await c.read();
  assert.deepEqual(p.requested, [
    w.viatomBp2wGatt.service,
    w.viatomBp2wGatt.command,
    w.viatomBp2wGatt.response,
  ]);
  assert.equal((await c.close()).linkClosed, true);
  assert.equal(p.device.gatt.connected, false);
});
test("truncated config,transport CRC and mismatched reply status fail rather than yielding malformed data", async () => {
  const p = peer({
      respond: (r) => (r.command === 0 ? new Uint8Array(27) : undefined),
    }),
    c = w.createViatomBp2w(p.options);
  await c.ready;
  await assert.rejects(c.getConfig());
  await c.close();
  assert.equal(p.state.closeCalls, 1);
  for (const opts of [{ badCrc: true }, { status: 2 }]) {
    const q = peer(opts),
      n = w.createViatomBp2w(q.options);
    await assert.rejects(n.ready);
    await n.close();
    assert.equal(q.state.closeCalls, 1);
  }
});
test("exclusive demand reader,deadline and cancellation use the canonical bounded owner", async () => {
  const p = peer(),
    c = w.createViatomBp2w(p.options);
  await c.ready;
  p.link.write = async () => {};
  const pending = c.read();
  await assert.rejects(c.getStatus(), (e) => e.code === "busy");
  await c.close();
  await assert.rejects(pending);
  const q = peer({ hold: true });
  const n = w.createViatomBp2w({ ...q.options, timeoutMs: 5 });
  await assert.rejects(n.ready, (e) => e.code === "deadline");
  await n.close();
  q.state.held?.();
  assert.equal(q.state.closeCalls, 1);
  const z = peer(),
    controller = new AbortController(),
    a = w.createViatomBp2w({ ...z.options, signal: controller.signal });
  await a.ready;
  z.link.write = async () => {};
  const work = a.read();
  controller.abort();
  await assert.rejects(work);
  await a.close();
  assert.equal(z.state.closeCalls, 1);
});
test("common live getters retain native raw data and select actual pulse/ECG origins", async () => {
  for (const type of [0, 1, 2, 3]) {
    const p = peer({ payload: bp2Payload({ type }) }),
      d = createHealthApi({
        d: w.viatomBp2wDevice({ heartRate: true, events: true }, p.options),
      }).device("d");
    await d.start({});
    const r = await d.getHeartRate();
    assert.equal(r.data.heartRate.origin, type < 2 ? "pulse" : "ecg");
    assert.equal(r.raw.data.profile, profile.profile);
    assert.equal(
      (await d.getEvents()).data.events.data.events[0].code.system,
      "viatom/bp2w-parameter",
    );
    await d.disconnect();
  }
});
test("BP result getter skips unrelated native branches without relabeling", async () => {
  let n = 0;
  const p = peer({
      respond: (r) =>
        r.command === 8
          ? bp2Payload({ type: [0, 2, 1][Math.min(n++, 2)] })
          : undefined,
    }),
    d = createHealthApi({
      d: w.viatomBp2wDevice({ bloodPressure: true }, p.options),
    }).device("d");
  await d.start({});
  const result = await d.getBloodPressure();
  assert.equal(result.data.bloodPressure.kind, "bp-result");
  assert.equal(result.data.bloodPressure.pressureUnit, "native");
  assert.equal(d.api.stats().ignored, 2);
  await d.disconnect();
});
test("stored BP19/ECG48 schemas are shared exactly while preserving the model profile and native clocks", () => {
  for (const kind of ["ecg", "blood-pressure"]) {
    const input = bp2Stored(kind),
      r = w.openViatomBp2wRecording(input, stored(kind)),
      m = r.metadata();
    assert.equal(m.profile, "bp2w-sdk139-stored");
    assert.equal(m.measurementTimeRawSeconds, 0xffffffff);
    assert.equal(m.clockBasis, "device-local-seconds");
    assert.equal(m.integrity, "unverified");
    if (kind === "ecg") {
      assert.equal(m.sampleRateHz, 125);
      assert.deepEqual(
        [...r.readBlock().data.values],
        [-32768, -1, 0, 1, 32767],
      );
      assert.equal(m.summary.heartRate, 65535);
    } else {
      assert.equal(r.readBlock().data.systolicRaw, 65535);
      assert.equal(m.unparsedBytes, 3);
    }
    input.fill(0);
    assert.equal(r.bytes()[0], 1);
    r.close();
    assert.throws(() => r.metadata());
  }
});
test("all signed16 stored ECG values survive block boundaries and explicit decimal calibration", () => {
  const words = Array.from({ length: 65536 }, (_, i) => i - 32768),
    r = w.openViatomBp2wRecording(bp2Stored("ecg", { words }), {
      ...stored("ecg"),
      calibration: "sdk-0.003098",
    });
  let at = 0;
  for (;;) {
    const b = r.readBlock(1001);
    for (let i = 0; i < b.count; i++, at++) {
      assert.equal(b.data.values[i], at - 32768);
      assert.equal(b.data.millivolts[i], (at - 32768) * 0.003098);
    }
    if (b.done) break;
  }
  assert.equal(at, 65536);
  r.close();
});
test("stored versions,truncation,caps and diagnosis sentinels are explicit", () => {
  for (const native of [null,false,0]) assert.throws(()=>w.viatomBp2wRecordingDevice({ecg:true},{...stored('ecg'),source:peer().options.source,bytes:bp2Stored(),native}));
  for (const result of [0xffffffff, 0xfffffffe, 0, 0x800001ff]) {
    const r = w.openViatomBp2wRecording(
      bp2Stored("ecg", { result }),
      stored("ecg"),
    );
    assert.equal(r.metadata().summary.diagnosis.raw, result);
    if (result >= 0xfffffffe)
      assert.equal(r.metadata().summary.diagnosis.fastHeartRate, false);
    r.close();
  }
  assert.throws(() =>
    w.openViatomBp2wRecording(bp2Stored(), {
      ...stored("ecg"),
      expectedVersion: 2,
    }),
  );
  assert.throws(() =>
    w.openViatomBp2wRecording(bp2Stored().slice(0, -1), stored("ecg")),
  );
  assert.throws(() =>
    w.openViatomBp2wRecording(bp2Stored(), { ...stored("ecg"), maxSamples: 1 }),
  );
});
test("native lists and bounded F2/F3/F4 downloads retain model/source and completion receipts", async () => {
  const p = files(),
    c = w.createViatomBp2w(p.options);
  await c.ready;
  assert.equal((await c.listFiles()).files[0].name, p.fileName);
  const f = await c.readFile(p.fileName);
  assert.equal(f.family, "bp2w");
  assert.equal(f.complete, true);
  assert.deepEqual(f.bytes, p.bytes);
  assert.equal((await c.close()).fileReadClosed, true);
  assert.equal(p.fileState.ends, 1);
});
test("finite byte-backed common handles expose independent summary HR and a checked end", async () => {
  const p = peer(),
    d = createHealthApi({
      d: w.viatomBp2wRecordingDevice(
        { ecg: true, heartRate: true, profile: true },
        {
          ...stored("ecg"),
          source: p.options.source,
          bytes: bp2Stored(),
          batchSamples: 2,
        },
      ),
    }).device("d");
  await d.start({});
  const rows = [];
  for await (const r of d.stream("ecg")) rows.push(...r.data.ecg.values);
  assert.deepEqual(rows, [-32768, -1, 0, 1, 32767]);
  assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65535);
  assert.equal(
    (await d.getProfile()).data.profile.profile,
    "bp2w-sdk139-stored",
  );
  assert.equal(d.api.connection().acquisition(), null);
  await d.disconnect();
});
test("compact native recording acquisition closes END/link before exposing typed finite data", async () => {
  const p = files(),
    { source, ...native } = p.options,
    d = createHealthApi({
      d: w.viatomBp2wRecordingDevice(
        { ecg: true, heartRate: true },
        {
          ...stored("ecg"),
          source,
          native: { ...native, fileName: p.fileName },
        },
      ),
    }).device("d");
  await d.start({});
  assert.equal(p.state.closeCalls, 1);
  assert.equal(p.fileState.ends, 1);
  const receipt = d.api.connection().acquisition();
  assert.equal(receipt.metadata.info.family, "bp2w");
  assert.equal(receipt.download.family, "bp2w");
  assert.equal("bytes" in receipt.download, false);
  assert.deepEqual(
    [...(await d.getEcg()).data.ecg.values],
    [-32768, -1, 0, 1, 32767],
  );
  await d.disconnect();
});
test("compact acquisition refuses failed END or unacknowledged native cleanup", async () => {
  for (const forced of [false, true]) {
    const p = files("ecg", forced ? {} : { endStatus: 2 });
    if (forced) p.link.close = async () => ({ forced: true });
    const { source, ...native } = p.options,
      d = createHealthApi({
        d: w.viatomBp2wRecordingDevice(
          { ecg: true },
          {
            ...stored("ecg"),
            source,
            native: { ...native, fileName: p.fileName },
          },
        ),
      }).device("d");
    await assert.rejects(d.start({}));
    await d.disconnect();
  }
});
