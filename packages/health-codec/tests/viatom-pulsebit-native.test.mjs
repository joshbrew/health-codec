import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatomPulsebit,
  viatomPulsebitGatt,
  viatomPulsebitRecordingDevice,
  openViatomPulsebitIndex,
} from "../dist/local/viatom/pulsebit.js";
import {
  createViatomPulsebit as rootCreate,
  createViatomCheckmeLe,
  ViatomError,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  nativePulsebit,
  nativePulsebitGatt,
  pulsebitPins,
  pulsebitName,
  pulsebitNativeSource,
} from "./fixtures/viatom-pulsebit-native.mjs";
import {
  pulsebitCounts,
  pulsebitRecording,
  pulsebitOptions,
} from "./fixtures/viatom-pulsebit.mjs";
import { reply } from "./fixtures/viatom.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("Pulsebit native public imports share one factory and both models start with pinned INFO only", async () => {
  assert.equal(createViatomPulsebit, rootCreate);
  for (const [model, id] of [
    ["Pulsebit", 9],
    ["HHM4", 76],
  ]) {
    const f = nativePulsebit({ model, fragment: 1 }),
      c = createViatomPulsebit(f.options);
    try {
      await c.ready;
      assert.deepEqual(
        f.nativeState.commands.map((r) => r.command),
        [20],
      );
      const m = c.metadata();
      assert.equal(m.model, model);
      assert.equal(m.sdkModelId, id);
      assert.equal(m.info.BranchCode, pulsebitPins.BranchCode);
      assert.equal(m.info.SN, pulsebitPins.SN);
      assert.deepEqual(m.info.json.Future, { value: 42 });
      assert.equal(m.startup, "info-only");
      assert.equal(c.read, undefined);
    } finally {
      const closed = await c.close();
      assert.equal(closed.nativeAcquisitionStopped, false);
      assert.equal(closed.linkClosed, true);
    }
  }
});
test("listing downloads1dlc.dat through03/04/05 and preserves duplicate names and device user slots", async () => {
  const f = nativePulsebit(),
    c = createViatomPulsebit(f.options);
  try {
    await c.ready;
    const r = await c.listFiles();
    assert.equal(r.files.length, 2);
    assert.equal(r.files[0].recordingName, pulsebitName);
    assert.equal(r.files[1].recordingName, pulsebitName);
    assert.deepEqual(
      r.files.map((x) => x.userSlot),
      [2, 1],
    );
    assert.equal(r.metadata.model, "Pulsebit");
    assert.equal(r.complete, true);
    assert.equal(r.end.status, 0);
    assert.equal(f.nativeState.name, "1dlc.dat");
    assert.ok(
      f.nativeState.commands.every((r) => [20, 3, 4, 5].includes(r.command)),
    );
    const chunks = f.nativeState.commands.filter((r) => r.command === 4);
    assert.deepEqual(
      chunks.map((r) => r.counter),
      chunks.map((_, i) => i),
    );
    assert.equal(c.metadata().fileState, "closed");
  } finally {
    await c.close();
  }
});
test("known recording names carry no app-user or device-slot prefix and raw bytes/END survive", async () => {
  const f = nativePulsebit({ model: "HHM4" }),
    c = createViatomPulsebit(f.options),
    chunks = [];
  try {
    await c.ready;
    const r = await c.readRecording(pulsebitName, {
      onChunk: async (part) => {
        await Promise.resolve();
        chunks.push(part);
      },
    });
    assert.equal(f.nativeState.name, pulsebitName);
    assert.deepEqual(r.bytes, pulsebitRecording());
    assert.equal(r.metadata.model, "HHM4");
    assert.equal(r.metadata.sdkModelId, 76);
    assert.equal(r.metadata.samples, pulsebitCounts.length);
    assert.equal(chunks.at(-1).done, true);
    assert.ok(chunks[0].raw.raw instanceof Uint8Array);
    assert.equal(r.integrity, "unverified");
    assert.equal(r.metadata.index, null);
  } finally {
    await c.close();
  }
});
test("list row budget reaches the native size check before content requests/allocation", async () => {
  const f = nativePulsebit(),
    c = createViatomPulsebit(f.options);
  await c.ready;
  await assert.rejects(c.listFiles({ maxRecords: 1 }), code("capacity"));
  await c.close();
  assert.equal(f.nativeState.chunks, 0);
  assert.deepEqual(
    f.nativeState.commands.map((r) => r.command),
    [20, 3, 5],
  );
});
test("empty native index is valid and partial17-byte indexes fail after acknowledged END", async () => {
  for (const n of [0, 18]) {
    const f = nativePulsebit({ files: { "1dlc.dat": new Uint8Array(n) } }),
      c = createViatomPulsebit(f.options);
    try {
      await c.ready;
      if (n === 0) assert.equal((await c.listFiles()).files.length, 0);
      else await assert.rejects(c.listFiles(), code("format"));
      assert.equal(f.nativeState.ends, 1);
    } finally {
      await c.close();
    }
  }
});
test("every required native identity pin rejects before list/live/file/clock access", async () => {
  for (const key of Object.keys(pulsebitPins)) {
    const f = nativePulsebit({ info: { [key]: "wrong" } }),
      c = createViatomPulsebit(f.options);
    await assert.rejects(c.ready, code("ownership"));
    await c.close();
    assert.deepEqual(
      f.nativeState.commands.map((r) => r.command),
      [20],
    );
  }
});
test("INFO refresh repeats stable identity guards and cannot replace pinned metadata", async () => {
  let count = 0;
  const f = nativePulsebit({
      respond: (q) =>
        q.command === 20 && ++count > 1
          ? new TextEncoder().encode(
              JSON.stringify({ ...pulsebitPins, BranchCode: "swapped" }),
            )
          : undefined,
    }),
    c = createViatomPulsebit(f.options);
  await c.ready;
  await assert.rejects(c.getInfo(), code("ownership"));
  assert.equal(c.metadata().info.BranchCode, pulsebitPins.BranchCode);
  await c.close();
});
test("strict reply counter policy and malformed size/status/CRC fail closed without success", async () => {
  for (const extra of [
    { replyCounter: 7 },
    { sizeReplyBytes: 3 },
    { endStatus: 1 },
    { badCommand: 4 },
  ]) {
    const f = nativePulsebit(extra),
      c = createViatomPulsebit(f.options);
    if (extra.replyCounter) await assert.rejects(c.ready, code("ownership"));
    else {
      await c.ready;
      await assert.rejects(c.readRecording(pulsebitName));
    }
    await c.close();
    assert.equal(c.closed, true);
  }
  const f = nativePulsebit({ replyCounter: 777 }),
    c = createViatomPulsebit({ ...f.options, responseCounter: "preserve" });
  try {
    await c.ready;
    assert.equal((await c.readRecording(pulsebitName)).complete, true);
  } finally {
    await c.close();
  }
});
test("manual clock writes only when requested and preserves explicit civil fields/raw acknowledgement", async () => {
  const f = nativePulsebit(),
    c = createViatomPulsebit(f.options);
  try {
    await c.ready;
    const r = await c.syncTime({
      year: 2026,
      month: 10,
      day: 29,
      hour: 12,
      minute: 34,
      second: 56,
    });
    assert.equal(r.text, "2026-10-29,12:34:56");
    assert.equal(f.nativeState.commands[1].command, 22);
    assert.deepEqual(
      JSON.parse(new TextDecoder().decode(f.nativeState.commands[1].payload)),
      { SetTIME: r.text },
    );
    assert.equal(r.response.status, 0);
  } finally {
    await c.close();
  }
});
test("native policy/input and recording decode failures reject before transfer begins", async () => {
  const f = nativePulsebit();
  for (const change of [
    { model: "ER1" },
    { profile: "auto" },
    { family: "oxy2" },
    { expectedInfo: { ...pulsebitPins, BranchCode: undefined } },
    { responseCounter: "auto" },
    { sizeReplyBytes: 3 },
  ])
    assert.throws(
      () => createViatomPulsebit({ ...f.options, ...change }),
      code("input"),
    );
  const c = createViatomPulsebit(f.options);
  try {
    await c.ready;
    await assert.rejects(
      c.readRecording(pulsebitName, {
        recording: { checksum: "preserve", waveform: "guess" },
      }),
      code("input"),
    );
    await assert.rejects(c.readRecording("../escape"));
    await assert.rejects(c.listFiles({ maxRecords: -1 }), code("input"));
    assert.equal(f.nativeState.starts, 0);
  } finally {
    await c.close();
  }
});
test("compact native common acquisition finishes END/close before exposing typed finite data and receipts", async () => {
  for (const model of ["Pulsebit", "HHM4"]) {
    const f = nativePulsebit({ model }),
      d = createHealthApi({
        board: viatomPulsebitRecordingDevice(
          { ecg: true, heartRate: true, profile: true },
          { ...pulsebitOptions(model), ...pulsebitNativeSource(f) },
        ),
      }).device("board");
    try {
      await d.start({});
      assert.equal(f.nativeState.ends, 1);
      assert.equal(f.state.closeCalls, 1);
      const c = d.api.connection(),
        a = c.acquisition();
      assert.equal(a.metadata.model, model);
      assert.equal(a.close.fileReadClosed, true);
      assert.equal(a.close.linkClosed, true);
      assert.equal(a.download.complete, true);
      assert.equal(a.download.bytes, undefined);
      const r = await d.getEcg();
      assert.deepEqual([...r.data.ecg.values], pulsebitCounts);
      assert.equal(r.raw.source.targetUserId, "fixture-owner");
      assert.equal((await d.getProfile()).data.profile.model, model);
      assert.equal((await d.getHeartRate()).raw.block.start, 0);
    } finally {
      await d.disconnect();
    }
  }
});
test("compact model mismatch and ambiguous byte/provider/native input reject before I/O", () => {
  const f = nativePulsebit();
  for (const change of [
    { model: "HHM4" },
    { bytes: pulsebitRecording() },
    { open: () => pulsebitRecording() },
  ])
    assert.throws(
      () =>
        viatomPulsebitRecordingDevice(
          { ecg: true },
          { ...pulsebitOptions(), ...pulsebitNativeSource(f), ...change },
        ),
      code("input"),
    );
  assert.equal(f.calls.length, 0);
});
test("compact native END failure or forced link close withholds a successful setup", async () => {
  for (const forced of [false, true]) {
    const f = nativePulsebit({ endStatus: forced ? 0 : 1 });
    if (forced) f.link.close = async () => ({ forced: true });
    const d = createHealthApi({
      board: viatomPulsebitRecordingDevice(
        { ecg: true },
        { ...pulsebitOptions(), ...pulsebitNativeSource(f) },
      ),
    }).device("board");
    try {
      await assert.rejects(d.start());
      assert.throws(() => d.api.connection());
    } finally {
      await d.disconnect();
    }
  }
});
test("native model/pins/options and compact receipts are independent snapshots", async () => {
  const f = nativePulsebit(),
    input = { ...f.options, expectedInfo: { ...f.options.expectedInfo } },
    c = createViatomPulsebit(input);
  input.model = "HHM4";
  input.expectedInfo.SN = "wrong";
  try {
    await c.ready;
    assert.equal(c.metadata().model, "Pulsebit");
    const m = c.metadata();
    m.info.raw.fill(0);
    m.info.json.SN = "wrong";
    assert.equal(c.metadata().info.SN, pulsebitPins.SN);
    await c.getInfo();
  } finally {
    await c.close();
  }
});
test("both selected browser/Capacitor facades use exact reviewed GATT and disconnect cleanly", async () => {
  for (const model of ["Pulsebit", "HHM4"]) {
    const f = nativePulsebitGatt(viatomPulsebitGatt, { model }),
      c = createViatomPulsebit(f.options);
    try {
      await c.ready;
      await c.listFiles();
      assert.deepEqual(f.requested, [
        viatomPulsebitGatt.service,
        viatomPulsebitGatt.command,
        viatomPulsebitGatt.response,
      ]);
    } finally {
      await c.close();
      assert.equal(f.device.gatt.connected, false);
    }
  }
});
test("Pulsebit and generic Checkme clients cannot steal the same owned host link", async () => {
  const f = nativePulsebit(),
    a = createViatomPulsebit(f.options);
  await a.ready;
  const b = createViatomCheckmeLe({
    ...f.options,
    profile: "checkme-le-classic-v1",
  });
  await assert.rejects(b.ready, code("ownership"));
  await b.close();
  assert.equal(f.state.closeCalls, 0);
  await a.close();
  assert.equal(f.state.closeCalls, 1);
});
test("chunk callback backpressure holds the busy lease;abort terminates the held download", async () => {
  const f = nativePulsebit(),
    c = createViatomPulsebit(f.options),
    abort = new AbortController();
  await c.ready;
  let release, entered;
  const wait = new Promise((r) => (release = r)),
    at = new Promise((r) => (entered = r));
  const p = c.readFile(pulsebitName, {
    signal: abort.signal,
    onChunk: () => {
      entered();
      return wait;
    },
  });
  void p.catch(() => {});
  await at;
  await assert.rejects(c.getInfo(), code("busy"));
  abort.abort();
  release();
  await assert.rejects(p);
  await c.close();
  assert.equal(c.closed, true);
});
