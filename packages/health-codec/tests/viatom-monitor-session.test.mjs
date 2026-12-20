import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatomEcg,
  viatomEcgDevice,
  viatomEcgGatt,
  ViatomError,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  monitorSessionFixture,
  monitorGattFixture,
  monitorFile,
  nativeName,
} from "./fixtures/viatom-monitor-session.mjs";
import { monitorPayload } from "./fixtures/viatom-monitor.mjs";
import { info } from "./fixtures/viatom.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
for (const family of ["er3", "lepod"]) {
  test(`${family} native start only reads pinned INFO then uses exact realtime/config/mode commands`, async () => {
    const f = monitorSessionFixture(family),
      c = createViatomEcg(f.options);
    await c.ready;
    assert.deepEqual(
      f.fileState.commands.map((r) => r.command),
      [225],
    );
    assert.equal(c.stats().polls, 0);
    const m = c.metadata();
    assert.equal(m.info.family, family);
    assert.equal(m.sampleRateHz, null);
    assert.equal(m.documentedNominalRateHz, 250);
    assert.equal(m.calibration, null);
    const r = await c.read();
    assert.equal(r.data.family, family);
    assert.equal(r.frame.command, family === "er3" ? 6 : 3);
    assert.equal(r.frame.payload.length, r.data.raw.length);
    assert.equal(r.data.parameters.heartRate, 4660);
    assert.equal(r.data.wave.decoded.channels, 8);
    assert.equal(r.data.wave.decoded.invalid[7], 1);
    assert.equal(r.clock.timeMs, r.frame.receivedTimeMs);
    assert.equal((await c.getMode()).mode, 0xf2345678);
    assert.deepEqual(
      (await c.getConfig()).payload,
      Uint8Array.of(0xa5, 0x7f, 9, 11),
    );
    assert.equal(typeof c.listFiles, "undefined");
    assert.deepEqual(f.fileState.commands.map((r) => r.sequence), [0, 1, 2, 3]);
    assert.ok(
      f.fileState.commands.every((r) =>
        [225, 0, 9, family === "er3" ? 6 : 3].includes(r.command),
      ),
    );
    assert.equal((await c.close()).forced, false);
  });
  test(`${family} shared native download takes a known name and preserves opaque file bytes/END`, async () => {
    const f = monitorSessionFixture(family),
      c = createViatomEcg(f.options);
    await c.ready;
    const chunks = [];
    const file = await c.readFile(nativeName, {
      onChunk: (r) => chunks.push(r),
    });
    assert.deepEqual(file.bytes, monitorFile);
    assert.equal(file.family, family);
    assert.equal(file.complete, true);
    assert.equal(file.end.command, 244);
    assert.deepEqual(f.fileState.commands.map((r) => r.sequence),
      f.fileState.commands.map((_, i) => i % 255));
    assert.ok(
      chunks.every((r) => r.family === family && r.raw.family === family),
    );
    assert.equal(
      f.fileState.commands.some((r) => r.command === 241),
      false,
    );
    assert.equal((await c.close()).fileReadClosed, true);
  });
  test(`${family} familiar typed vitals share one owner and preserve native status/scale provenance`, async () => {
    const f = monitorSessionFixture(family),
      d = createHealthApi({
        d: viatomEcgDevice(
          {
            ecg: true,
            heartRate: true,
            oxygenSaturation: true,
            temperature: true,
            respiration: true,
            profile: true,
            activity: true,
          },
          f.options,
        ),
      }).device("d");
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.family, family);
    assert.equal(d.api.connection().stats().polls, 0);
    const e = await d.getEcg();
    assert.equal(e.data.ecg.decoded.channels, 8);
    assert.equal(e.raw.data.wave.firstIndexRaw, 0xf1234567);
    assert.equal((await d.getHeartRate()).data.heartRate.values[0], 4660);
    const oxygen = await d.getOxygenSaturation();
    assert.equal(oxygen.data.oxygenSaturation.values[0], 97);
    const temp = await d.getTemperature();
    assert.equal(temp.data.temperature.values[0], 36.51);
    assert.equal(temp.data.temperature.rawValues[0], 3651);
    assert.equal((await d.getRespiration()).data.respiration.values[0], 18);
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.linkClosed, true);
  });
  test(`${family} raw preservation mode keeps unsupported compression and lead data inspectable`, async () => {
    const f = monitorSessionFixture(family, {
      payload: monitorPayload(family, { leadType: 255, compressionType: 9 }),
    });
    f.options.decode = { wave: "preserve" };
    const c = createViatomEcg(f.options);
    await c.ready;
    const r = await c.read();
    assert.equal(r.data.wave.decoded, null);
    assert.equal(r.data.parameters.leadType, 255);
    assert.ok(r.data.wave.compressed.length > 0);
    await c.close();
  });
  test(`${family} granted Web Bluetooth/Capacitor-compatible session uses shared UUIDs and cleanup`, async () => {
    const f = monitorGattFixture(family, viatomEcgGatt),
      c = createViatomEcg(f.options);
    await c.ready;
    assert.equal((await c.read()).data.family, family);
    assert.deepEqual(f.requested, [
      viatomEcgGatt.service,
      viatomEcgGatt.command,
      viatomEcgGatt.response,
    ]);
    await c.close();
    assert.equal(f.device.gatt.connected, false);
  });
}
test("monitor pins/decode policy reject before transport open and cannot use single-lead gain options", () => {
  for (const family of ["er3", "lepod"])
    for (const patch of [
      { expectedBranch: undefined },
      { expectedFirmware: undefined },
      { calibration: "native-counts" },
      {
        decode: {
          wave: {
            codec: "delta8-mask16-v1",
            expectedCompressionType: family === "er3" ? 3 : undefined,
          },
        },
      },
      {
        decode: {
          wave: {
            codec: "delta8-mask16-v1",
            ...(family === "lepod" ? { expectedCompressionType: 3 } : {}),
            maxFrames: 0,
          },
        },
      },
    ]) {
      const f = monitorSessionFixture(family);
      assert.throws(
        () => createViatomEcg({ ...f.options, ...patch }),
        code("input"),
      );
      assert.equal(f.calls.length, 0);
    }
});
test("monitor exact INFO pins apply on refresh and borrowed native owners cannot be stolen", async () => {
  const f = monitorSessionFixture(),
    c = createViatomEcg(f.options);
  await c.ready;
  const other = createViatomEcg(f.options);
  await assert.rejects(other.ready, code("ownership"));
  await other.close();
  assert.equal(c.closed, false);
  assert.equal(f.state.closeCalls, 0);
  await c.close();
  const g = monitorSessionFixture("lepod");
  g.options.expectedBranch = "WRONG001";
  const c2 = createViatomEcg(g.options);
  await assert.rejects(c2.ready, code("ownership"));
  assert.deepEqual(
    g.fileState.commands.map((c) => c.command),
    [225],
  );
  await c2.close();
  for (const offset of [1, 9]) {
    let infos = 0;
    const peer = monitorSessionFixture("lepod", {
      respond: (r) => {
        if (r.command !== 225) return;
        const b = info();
        if (++infos > 1) b[offset] ^= 1;
        return b;
      },
    });
    const session = createViatomEcg(peer.options);
    await session.ready;
    await assert.rejects(session.getInfo(), code("ownership"));
    assert.equal((await session.close()).linkClosed, true);
    assert.equal(session.stats().polls, 0);
  }
});
test("monitor policy snapshots nested options and does not let caller mutation change decoding", async () => {
  const f = monitorSessionFixture("lepod"),
    definition = viatomEcgDevice({ ecg: true, profile: true }, f.options);
  f.options.decode.wave.expectedCompressionType = 9;
  f.options.expectedFirmware[0] = 99;
  const d = createHealthApi({ d: definition }).device("d");
  await d.start({});
  assert.equal((await d.getEcg()).data.ecg.decoded.channels, 8);
  await d.disconnect();
});
test("monitor malformed payloads,wrong compression and native mode lengths fail closed", async () => {
  for (const options of [
    { payload: new Uint8Array(21) },
    { payload: monitorPayload("lepod", { compressionType: 9 }) },
    { respond: (r) => (r.command === 0 ? new Uint8Array() : undefined) },
    { respond: (r) => (r.command === 0 ? new Uint8Array(5) : undefined) },
  ]) {
    const f = monitorSessionFixture("lepod", options),
      c = createViatomEcg(f.options);
    await c.ready;
    await assert.rejects(options.respond ? c.getMode() : c.read());
    assert.equal((await c.close()).linkClosed, true);
  }
});
test("monitor download cancellation retains unacknowledged remote END and shared native deadlines", async () => {
  const f = monitorSessionFixture("er3"),
    c = createViatomEcg(f.options);
  await c.ready;
  const a = new AbortController();
  await assert.rejects(
    c.readFile(nativeName, { signal: a.signal, onChunk: () => a.abort() }),
  );
  assert.equal((await c.close()).fileReadClosed, false);
});
