import test from "node:test";
import assert from "node:assert/strict";
import {
  createViatomEcg,
  viatomEcgDevice,
  decodeViatomEcgInfo,
  decodeViatomEcgLive,
  viatomEcgGatt,
  createViatom,
  createViatomDecoder,
  encodeViatomRequest,
  ViatomError,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  ecgFixture,
  ecgPayload,
  ecgGattFixture,
  counts,
  nativeName,
  opaqueRecording,
} from "./fixtures/viatom-ecg.mjs";
import { info, reply } from "./fixtures/viatom.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("ECG decoders preserve native counts,sentinels,reserved fields and explicit scale provenance", () => {
  for (const f of ["er1", "er2"]) {
    const b = ecgPayload(),
      r = decodeViatomEcgLive(f, b);
    assert.deepEqual(Array.from(r.wave.values), counts);
    assert.equal(r.wave.invalid.at(-1), 1);
    assert.equal(r.wave.millivolts, null);
    assert.equal(r.parameters.heartRate, 4660);
    assert.equal(r.parameters.recordTimeRaw, 0xfedcba98);
    assert.equal(r.parameters.batteryPercent, 85);
    assert.equal(r.wave.sampleRateHz, 125);
    assert.equal(r.parameters.rFlag, f === "er2" ? true : null);
    assert.equal(r.parameters.batteryState, f === "er2" ? 3 : null);
    assert.equal(r.parameters.leadOn, f === "er1" ? false : null);
    const scaled = decodeViatomEcgLive(f, b, "documented-0.002467");
    assert.equal(scaled.wave.millivolts[1], counts[1] * 0.002467);
    assert.ok(Number.isNaN(scaled.wave.millivolts.at(-1)));
    assert.deepEqual(Array.from(scaled.wave.values), counts);
    assert.notEqual(
      decodeViatomEcgLive(f, b, "sdk-analog-ratio").wave
        .scaleMillivoltsPerCount,
      0.002467,
    );
    b.fill(0);
    assert.equal(r.wave.values[0], -32768);
    assert.equal(r.raw[9], 109);
    const metadata = decodeViatomEcgInfo(f, info("oxy2"));
    assert.equal(metadata.family, f);
    assert.equal(metadata.headerProfile, "lepu-info-maxlen31-serial38");
    assert.ok(metadata.reserved18To19 instanceof Uint8Array);
    assert.equal(Object.hasOwn(metadata, "projectId"), false);
  }
});
test("ECG counts/lengths/unknown profiles reject without tail repair or zero insertion", () => {
  for (const b of [
    new Uint8Array(21),
    ecgPayload().slice(0, -1),
    Uint8Array.from([...ecgPayload(), 0]),
    (() => {
      const b = ecgPayload();
      b[21] = 1;
      return b;
    })(),
  ])
    assert.throws(() => decodeViatomEcgLive("er1", b));
  assert.throws(() => decodeViatomEcgLive("er3", ecgPayload()), code("input"));
  assert.throws(
    () => decodeViatomEcgLive("er1", ecgPayload(), "guess"),
    code("input"),
  );
  assert.equal(
    decodeViatomEcgLive("er1", ecgPayload({ run: 0 })).parameters
      .recordTimeSeconds,
    null,
  );
  assert.equal(
    decodeViatomEcgLive("er2", ecgPayload({ run: 0 })).parameters
      .recordTimeSeconds,
    0xfedcba98,
  );
  assert.equal(
    decodeViatomEcgLive("er1", ecgPayload({ samples: [] })).wave.values.length,
    0,
  );
});
for (const family of ["er1", "er2"]) {
  test(`${family} uses shared A5 framing at every split and exact selected profile`, () => {
    const b = reply("oxy2", 3, 2, ecgPayload());
    for (let split = 1; split < b.length; split++) {
      const d = createViatomDecoder(family);
      assert.equal(d.push(b.slice(0, split)).length, 0);
      const r = d.push(b.slice(split))[0];
      assert.equal(r.family, family);
      assert.deepEqual(r.payload, ecgPayload());
    }
    const request = encodeViatomRequest(
      family,
      3,
      1,
      family === "er1" ? Uint8Array.of(125) : undefined,
    );
    assert.equal(request[0], 165);
    assert.equal(request[5], family === "er1" ? 1 : 0);
  });
  test(`${family} INFO-only setup,demand data and opaque native downloads retain exact bytes`, async () => {
    const f = ecgFixture(family),
      c = createViatomEcg(f.options);
    await c.ready;
    assert.deepEqual(
      f.fileState.commands.map((c) => c.command),
      [225],
    );
    assert.equal(c.stats().polls, 0);
    assert.equal(c.metadata().info.family, family);
    const r = await c.read();
    assert.equal(r.frame.family, family);
    assert.equal(r.clock.timeMs, r.frame.receivedTimeMs);
    assert.deepEqual(Array.from(r.data.wave.values), counts);
    assert.deepEqual(
      Array.from(f.fileState.commands.at(-1).payload),
      family === "er1" ? [125] : [],
    );
    assert.deepEqual((await c.getConfig()).payload, Uint8Array.of(1, 150, 170));
    assert.equal((await c.listFiles()).files[0].name, nativeName);
    const chunks = [];
    const file = await c.readFile(nativeName, {
      onChunk: (r) => chunks.push(r),
    });
    assert.deepEqual(file.bytes, opaqueRecording);
    assert.equal(file.family, family);
    assert.ok(chunks.every((r) => r.raw.family === family));
    assert.equal(file.end.command, 244);
    if (family === "er2")
      assert.ok(
        f.fileState.commands
          .filter((c) => c.command >= 242 && c.command <= 244)
          .every((c) => c.sequence === 0),
      );
    const closed = await c.close();
    assert.equal(closed.fileReadClosed, true);
    assert.equal(closed.linkClosed, true);
    assert.equal(closed.nativeAcquisitionStopped, false);
    assert.equal(closed.forced, false);
    assert.equal(f.state.closeCalls, 1);
  });
  test(`${family} familiar common getters preserve raw typed data and profile reads do not poll`, async () => {
    const f = ecgFixture(family),
      d = createHealthApi({
        d: viatomEcgDevice(
          { ecg: true, heartRate: true, activity: true, profile: true },
          f.options,
        ),
      }).device("d");
    await d.start({});
    assert.equal((await d.getProfile()).data.profile.family, family);
    assert.equal(d.api.connection().stats().polls, 0);
    const r = await d.getEcg();
    assert.deepEqual(Array.from(r.data.ecg.values), counts);
    assert.ok(r.raw.frame.raw instanceof Uint8Array);
    assert.equal(r.raw.data.family, family);
    assert.equal((await d.getHeartRate()).data.heartRate.values[0], 4660);
    await d.disconnect();
    assert.equal(d.api.lastCloseResult.linkClosed, true);
  });
  test(`${family} exact selected Web Bluetooth/Capacitor facade subscribes and closes native link`, async () => {
    const f = ecgGattFixture(family, viatomEcgGatt),
      c = createViatomEcg(f.options);
    await c.ready;
    assert.deepEqual(Array.from((await c.read()).data.wave.values), counts);
    assert.deepEqual(f.requested, [
      viatomEcgGatt.service,
      viatomEcgGatt.command,
      viatomEcgGatt.response,
    ]);
    await c.close();
    assert.equal(f.device.gatt.connected, false);
  });
}
test("ECG firmware/branch/serial pins and bad configuration reject without native write controls", async () => {
  for (const patch of [
    { expectedSerial: "wrong" },
    { expectedBranch: "WRONG001" },
    { expectedFirmware: [9, 0, 0, 0] },
  ]) {
    const f = ecgFixture(),
      c = createViatomEcg({ ...f.options, ...patch });
    await assert.rejects(c.ready, code("ownership"));
    assert.deepEqual(
      f.fileState.commands.map((c) => c.command),
      [225],
    );
    assert.equal((await c.close()).linkClosed, true);
  }
  for (const patch of [
    { family: "er4" },
    { calibration: "guess" },
    { expectedFirmware: [1] },
    { expectedFirmware: [1, , 3, 4] },
    { expectedBranch: "bad" },
    { timeoutMs: 0 },
  ]) {
    const f = ecgFixture();
    assert.throws(
      () => createViatomEcg({ ...f.options, ...patch }),
      code("input"),
    );
    assert.equal(f.calls.length, 0);
  }
  const f = ecgFixture();
  assert.throws(
    () => viatomEcgDevice({ ecg: true, ppg: true }, f.options),
    code("input"),
  );
});
test("ECG source fault,sequence mismatch,CRC and malformed samples fail closed with sanitized errors", async () => {
  for (const kind of ["status", "sequence", "crc", "payload"]) {
    const f = ecgFixture("er1", {
        respond: ({ command }) =>
          command === 3
            ? kind === "status"
              ? { payload: ecgPayload(), status: 0xf2 }
              : kind === "payload"
                ? new Uint8Array(21)
                : undefined
            : undefined,
      }),
      c = createViatomEcg(f.options);
    await c.ready;
    if (kind === "sequence" || kind === "crc")
      f.link.write = async (b) => {
        const r = reply(
          "oxy2",
          3,
          kind === "sequence" ? 99 : b[4],
          ecgPayload(),
        );
        if (kind === "crc") r[r.length - 1] ^= 1;
        f.state.notifications(r);
      };
    await assert.rejects(
      c.read(),
      code(
        kind === "status"
          ? "access-required"
          : kind === "sequence"
            ? "ownership"
            : kind === "crc"
              ? "format"
              : "capacity",
      ),
    );
    assert.equal((await c.close()).linkClosed, true);
  }
  const f = ecgFixture(),
    c = createViatomEcg(f.options);
  await c.ready;
  f.link.write = async () => {
    throw Error("private diagnostics");
  };
  await assert.rejects(c.read(), (e) => e.message === "Viatom transport");
  await c.close();
});
test("ECG download caps/callback failure release only the owned remote handle;unacknowledged END withholds success", async () => {
  for (const options of [
    { maxBytes: 1 },
    { maxChunks: 1 },
    {
      onChunk: () => {
        throw Error("consumer secret");
      },
    },
  ]) {
    const f = ecgFixture(),
      c = createViatomEcg(f.options);
    await c.ready;
    await assert.rejects(c.readFile(nativeName, options));
    assert.equal((await c.close()).fileReadClosed, true);
    assert.equal(f.fileState.ends, 1);
  }
  const f = ecgFixture("er2", { endStatus: 0xe1 }),
    c = createViatomEcg(f.options);
  await c.ready;
  await assert.rejects(c.readFile(nativeName), code("device"));
  assert.equal((await c.close()).fileReadClosed, false);
});
test("ECG abort,deadline and busy admission preserve exclusive demand lifecycle", async () => {
  for (const mode of ["abort", "deadline"]) {
    const f = ecgFixture(),
      a = new AbortController(),
      c = createViatomEcg({ ...f.options, signal: a.signal, timeoutMs: 15 });
    await c.ready;
    f.link.write = async () => {};
    const r = c.read();
    await assert.rejects(c.read(), code("busy"));
    if (mode === "abort") a.abort();
    await assert.rejects(r, code(mode === "abort" ? "aborted" : "deadline"));
    assert.equal((await c.close()).linkClosed, true);
  }
});
test("ECG and oximetry share host byte-link ownership and cannot steal each other", async () => {
  const f = ecgFixture(),
    oxy = createViatom({ ...f.options, family: "oxy2" });
  await oxy.ready;
  const c = createViatomEcg(f.options);
  await assert.rejects(c.ready, code("ownership"));
  await c.close();
  assert.equal(f.state.closeCalls, 0);
  assert.equal(oxy.closed, false);
  await oxy.close();
  assert.equal(f.state.closeCalls, 1);
});
test("Viatom lifetime close promise is stable during reentrant native abort callbacks", async () => {
  for (const ecg of [true, false]) {
    const f = ecgFixture();
    let c, reentered;
    const options = {
      ...f.options,
      family: ecg ? "er1" : "oxy2",
      openLink: (signal) => {
        signal.addEventListener(
          "abort",
          () => {
            reentered = c.close();
          },
          { once: true },
        );
        return f.link;
      },
    };
    c = ecg ? createViatomEcg(options) : createViatom(options);
    await c.ready;
    const closing = c.close();
    await closing;
    assert.equal(reentered, closing);
    assert.equal(f.state.closeCalls, 1);
  }
});
test("late ECG providers are closed and noncooperative native work keeps forced receipts honest", async () => {
  const f = ecgFixture(),
    a = new AbortController();
  let release;
  const c = createViatomEcg({
    ...f.options,
    signal: a.signal,
    closeTimeoutMs: 5,
    openLink: () =>
      new Promise((r) => {
        release = () => r(f.link);
      }),
  });
  while (!release) await new Promise((r) => setTimeout(r, 1));
  a.abort();
  await assert.rejects(c.ready);
  assert.equal((await c.close()).forced, true);
  release();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(f.state.closeCalls, 1);
  const f2 = ecgFixture(),
    c2 = createViatomEcg({ ...f2.options, timeoutMs: 10, closeTimeoutMs: 5 });
  await c2.ready;
  let finish;
  f2.link.write = () =>
    new Promise((r) => {
      finish = r;
    });
  await assert.rejects(c2.read(), code("deadline"));
  const closed = await c2.close();
  assert.equal(closed.forced, true);
  assert.equal(closed.linkClosed, false);
  finish();
});
test("ECG raw chunk observers apply backpressure and cannot change the downloaded file", async () => {
  const f = ecgFixture(),
    c = createViatomEcg(f.options);
  await c.ready;
  let release,
    seen = 0;
  const p = c.readFile(nativeName, {
    onChunk: async (chunk) => {
      seen++;
      chunk.raw.payload.fill(0);
      if (seen === 1)
        await new Promise((r) => {
          release = r;
        });
    },
  });
  while (!release) await new Promise((r) => setTimeout(r, 1));
  assert.equal(f.fileState.chunks, 1);
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(f.fileState.chunks, 1);
  release();
  assert.deepEqual((await p).bytes, opaqueRecording);
  await c.close();
});
test("ECG file cancellation never claims END and invalid file arguments cannot start a transfer", async () => {
  const f = ecgFixture(),
    c = createViatomEcg(f.options);
  await c.ready;
  for (const name of ["../secret", "record/1", "x".repeat(17)])
    await assert.rejects(c.readFile(name), code("input"));
  assert.equal(f.fileState.opened, 0);
  const a = new AbortController();
  await assert.rejects(
    c.readFile(nativeName, { signal: AbortSignal.abort() }),
    code("aborted"),
  );
  assert.equal(f.fileState.opened, 0);
  const p = c.readFile(nativeName, {
    signal: a.signal,
    onChunk: () => {
      a.abort();
    },
  });
  await assert.rejects(p);
  assert.equal((await c.close()).fileReadClosed, false);
});
