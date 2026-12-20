import test from "node:test";
import assert from "node:assert/strict";
import {
  viatomCrc8,
  encodeViatomRequest,
  createViatomDecoder,
  decodeViatomLive,
  decodeViatomInfo,
  openViatomRecording,
  createViatom,
  viatomDevice,
  viatomRecordingDevice,
  ViatomError,
  viatomGatt,
} from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  source,
  reply,
  info,
  live,
  recording,
  fixture,
  gattFixture,
} from "./fixtures/viatom.mjs";
const code = (c) => (e) => e instanceof ViatomError && e.code === c;
test("published CRC vector and OxyII command bytes match", () => {
  assert.equal(viatomCrc8(new TextEncoder().encode("123456789")), 244);
  assert.deepEqual(
    [...encodeViatomRequest("oxy2", 225, 2)],
    [165, 225, 30, 0, 2, 0, 0, 191],
  );
});
for (const family of ["oxy", "oxy2"])
  test(
    family +
      " framing handles all split points,coalescing,native counters and owned data",
    () => {
      const bytes = reply(
        family,
        4,
        family === "oxy" ? 65535 : 255,
        Uint8Array.of(0, 127, 255),
      );
      for (let split = 1; split < bytes.length; split++) {
        const d = createViatomDecoder(family),
          a = d.push(bytes.slice(0, split)),
          b = d.push(bytes.slice(split));
        assert.equal(a.length, 0);
        assert.equal(b.length, 1);
        assert.equal(b[0].sequence, family === "oxy" ? 65535 : 255);
        assert.deepEqual([...b[0].payload], [0, 127, 255]);
      }
      const d = createViatomDecoder(family);
      assert.equal(d.push(Uint8Array.from([...bytes, ...bytes])).length, 2);
    },
  );
test("corrupt CRC/complement,length overflow and decoder failure reject without speculative resync", () => {
  const valid = reply("oxy2", 4, 0, Uint8Array.of(1));
  for (const index of [0, 2, valid.length - 1]) {
    const b = valid.slice();
    b[index] ^= 1;
    const d = createViatomDecoder("oxy2");
    assert.throws(() => d.push(b));
    assert.throws(() => d.push(valid), code("closed"));
  }
  assert.throws(
    () =>
      createViatomDecoder("oxy2", 1).push(
        reply("oxy2", 4, 0, Uint8Array.of(1, 2)),
      ),
    code("capacity"),
  );
});
test("OxyII live preserves independent sentinels,all native fields and PPG markers without smoothing", () => {
  const b = live();
  b[6] = 0;
  const r = decodeViatomLive("oxy2", 4, b);
  assert.equal(r.spo2Invalid, true);
  assert.equal(r.pulseInvalid, false);
  assert.equal(r.pulseRate, 65);
  assert.equal(r.reportedDuration, 123);
  assert.equal(r.wave.sourceOffset, 0xffffffff);
  assert.deepEqual([...r.wave.values], [10, 156, 246, 20]);
  assert.deepEqual([...r.wave.marker], [0, 1, 1, 0]);
  assert.equal(r.wave.sampleRateHz, null);
  assert.equal(r.motion, 23);
});
test("Oxy native parameters and waveform remain distinct readings", () => {
  const p = decodeViatomLive("oxy", 23, live("oxy", 23)),
    w = decodeViatomLive("oxy", 27, live("oxy", 27));
  assert.equal(p.pulseRate, 511);
  assert.equal(p.pulseInvalid, true);
  assert.equal(p.spo2Invalid, false);
  assert.equal(p.steps, 0xffffffff);
  assert.equal(p.leadOn, true);
  assert.equal(w.pulseRate, 65);
  assert.deepEqual([...w.wave.values], [10, 156, 246, 20]);
});
test("malformed live lengths/wave counts and unsupported commands do not truncate samples", () => {
  const b = live();
  b[24] = 200;
  assert.throws(() => decodeViatomLive("oxy2", 4, b), code("format"));
  assert.throws(
    () => decodeViatomLive("oxy2", 4, new Uint8Array(19)),
    code("format"),
  );
  assert.throws(() => decodeViatomLive("oxy", 4, b), code("unsupported"));
});
test("metadata retains original known/unknown JSON fields and raw bytes", () => {
  const a = decodeViatomInfo("oxy", info("oxy"));
  assert.equal(a.SN, "SYNTHETIC");
  assert.equal(a.FileVer, 3);
  assert.equal(a.HardwareVer, "synthetic");
  assert.deepEqual(a.json.Future, { value: 2 });
  const b = decodeViatomInfo("oxy2", info());
  assert.deepEqual(b.firmware, [1, 0, 5, 0]);
  assert.equal(b.serial, "SYNTHETIC");
  assert.equal(b.calendar.year, 2026);
  assert.equal(b.maxPacketLength, 512);
  const bad = info();
  bad[37] = 40;
  assert.throws(() => decodeViatomInfo("oxy2", bad), code("format"));
});
for (const family of ["oxy", "oxy2"])
  test(
    family +
      " finalized recording preserves raw samples,flags,summary and non-UTC native timing",
    () => {
      const raw = recording(family),
        r = openViatomRecording(raw, { family }),
        m = r.metadata(),
        b = r.readBlock(0, 2);
      raw.fill(0);
      assert.deepEqual([...b.spo2], [97, family === "oxy" ? 0 : 255]);
      assert.deepEqual([...b.pulseRate], [65, family === "oxy" ? 65535 : 255]);
      assert.equal(b.spo2Invalid[1], 1);
      assert.equal(b.pulseInvalid[1], 1);
      assert.equal(m.summary.oxygenScoreRaw, 255);
      assert.equal(m.summary.steps, 0xffffffff);
      assert.equal(b.done, true);
      assert.deepEqual([...b.sampleIndices], [0, 1]);
      if (family === "oxy") {
        assert.equal(m.timing.kind, "device-calendar");
        assert.equal(m.timing.day, 29);
        assert.equal(m.timing.nominalInterval.numerator, 8);
      } else {
        assert.equal(m.integrity, "sum32-verified");
        assert.equal(m.timing.kind, "device-wall-word");
        assert.equal(m.timing.word8, 1700000000);
      }
    },
  );
test("two-byte records have no fabricated motion channel", () => {
  const r = openViatomRecording(recording("oxy2", { width: 2 }), {
    family: "oxy2",
  });
  assert.equal(r.metadata().stride, 2);
  assert.equal(r.readBlock(0, 2).motion, null);
});
test("duplicate Oxy samples and declared-length discrepancies remain native", () => {
  const b = recording("oxy", { duplicate: true });
  new DataView(b.buffer).setUint32(9, 50, true);
  const r = openViatomRecording(b, { family: "oxy" });
  assert.equal(r.metadata().samples, 4);
  assert.equal(r.metadata().declaredBytes, 50);
  assert.deepEqual([...r.readBlock(0, 4).spo2], [97, 97, 0, 0]);
});
test("checksum mismatches require explicit preservation and remain labeled", () => {
  const b = recording("oxy2", { checksum: false });
  assert.throws(
    () => openViatomRecording(b, { family: "oxy2" }),
    code("format"),
  );
  assert.equal(
    openViatomRecording(b, { family: "oxy2", checksum: "preserve" }).metadata()
      .integrity,
    "sum32-mismatch",
  );
});
test("truncated/unfinalized,wrong widths/counts and invalid calendars fail without guessing", () => {
  const a = recording("oxy2");
  for (const end of [10, a.length - 1])
    assert.throws(() =>
      openViatomRecording(a.slice(0, end), { family: "oxy2" }),
    );
  const b = a.slice(),
    t = b.length - 48;
  b[t + 18] = 5;
  assert.throws(() => openViatomRecording(b, { family: "oxy2" }));
  const c = recording("oxy");
  c[4] = 2;
  c[5] = 30;
  assert.throws(
    () => openViatomRecording(c, { family: "oxy" }),
    code("format"),
  );
});
test("recording bounds and returned-buffer isolation preserve future reads", () => {
  assert.throws(
    () => openViatomRecording(recording(), { family: "oxy2", maxBytes: 40 }),
    code("capacity"),
  );
  const r = openViatomRecording(recording(), { family: "oxy2" });
  r.bytes().fill(0);
  r.metadata().header.fill(0);
  assert.equal(r.metadata().header[0], 1);
  assert.throws(() => r.readBlock(0, 5000), code("input"));
});
for (const family of ["oxy", "oxy2"])
  test(
    family +
      " demand session has no idle poll,typed metadata and serialized raw reads",
    async () => {
      const f = fixture(family),
        c = createViatom(f.options);
      await c.ready;
      try {
        assert.equal(c.stats().polls, 0);
        const r = await c.read();
        assert.equal(r.source.targetUserId, "fixture-owner");
        assert.equal(r.source.deviceId, "selected");
        assert.equal(r.clockBasis, "host-receipt");
        assert.equal(r.readings.length, family === "oxy" ? 2 : 1);
        assert.equal(r.readings.at(-1).wave.values[1], 156);
        assert.equal(c.stats().polls, 1);
        if (family === "oxy2") {
          assert.equal((await c.getConfig()).brightness, 7);
          assert.equal((await c.getBattery()).millivolts, 4660);
        }
      } finally {
        const r = await c.close();
        assert.equal(r.nativeAcquisitionStopped, false);
      }
      assert.equal(f.state.closeCalls, 1);
    },
  );
test("source pin and native status failures close without configuration/authentication writes", async () => {
  for (const opts of [{ expectedSerial: "other" }, {}]) {
    const f = fixture("oxy2", opts.expectedSerial ? {} : { status: 242 }),
      c = createViatom({ ...f.options, ...opts });
    await assert.rejects(c.ready);
    await c.close();
    assert.equal(f.state.closeCalls, 1);
    assert.ok(f.calls.every((c) => c[1] === 225));
  }
});
test("setup/read timeouts and late link closure are bounded", async () => {
  const f = fixture("oxy2", { hold: true }),
    c = createViatom({ ...f.options, timeoutMs: 5 });
  await assert.rejects(c.ready, code("deadline"));
  await c.close();
  assert.equal(f.state.closeCalls, 1);
  let release,
    closes = 0;
  const late = createViatom({
    ...fixture().options,
    timeoutMs: 5,
    openLink: () => new Promise((r) => (release = r)),
  });
  await assert.rejects(late.ready, code("deadline"));
  await late.close();
  release({
    ...fixture().link,
    async close() {
      closes++;
      return { forced: false };
    },
  });
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(closes, 1);
});
test("live common getters preserve both Oxy polls and avoid profile acquisition", async () => {
  const f = fixture("oxy"),
    d = createHealthApi({
      d: viatomDevice(
        { oxygenSaturation: true, heartRate: true, ppg: true, profile: true },
        f.options,
      ),
    }).device("d");
  await d.start({});
  try {
    const p = await d.getProfile();
    assert.equal(p.raw.kind, "profile");
    assert.equal(d.api.connection().stats().polls, 0);
    const a = await d.getHeartRate();
    assert.deepEqual([...a.data.heartRate.values], [511, 65]);
    assert.deepEqual([...a.data.heartRate.invalid], [1, 0]);
    assert.equal(a.raw.frames.length, 2);
    const w = await d.getPpg();
    assert.equal(w.data.ppg[0].values[1], 156);
  } finally {
    await d.disconnect();
  }
});
test("finite recording common streams end exactly and expose original bytes", async () => {
  const d = createHealthApi({
    d: viatomRecordingDevice(
      { oxygenSaturation: true, profile: true, events: true },
      { family: "oxy2", source, open: () => recording(), batchSamples: 1 },
    ),
  }).device("d");
  await d.start({});
  try {
    await d.getProfile();
    let count = 0;
    for await (const r of d.stream("oxygenSaturation")) {
      assert.equal(r.status, "ok");
      assert.equal(r.raw.block.count, 1);
      count++;
    }
    assert.equal(count, 2);
    assert.equal(d.api.connection().bytes().length, recording().length);
    let after = 0;
    for await (const _r of d.stream("oxygenSaturation")) after++;
    assert.equal(after, 0);
  } finally {
    await d.disconnect();
  }
});
for (const family of ["oxy", "oxy2"])
  test(
    family + " selected GATT facade subscribes to exact UUIDs and disconnects",
    async () => {
      const f = gattFixture(family, viatomGatt[family]),
        c = createViatom(f.options);
      await c.ready;
      assert.equal(f.device.gatt.connected, true);
      assert.deepEqual(f.requested, [
        viatomGatt[family].service,
        viatomGatt[family].command,
        viatomGatt[family].response,
      ]);
      const r = await c.read();
      assert.equal(r.readings.at(-1).spo2, 97);
      assert.equal("getConfig" in c, family === "oxy2");
      const end = await c.close();
      assert.equal(end.linkClosed, true);
      assert.equal(f.device.gatt.connected, false);
    },
  );
test("fresh wrong-identity links close; borrowed links are neither used nor closed", async () => {
  const wrong = fixture(),
    bad = createViatom({ ...wrong.options, expectedDeviceId: "other" });
  await assert.rejects(bad.ready, code("ownership"));
  await bad.close();
  assert.equal(wrong.state.closeCalls, 1);
  const f = fixture(),
    first = createViatom(f.options);
  await first.ready;
  const second = createViatom(f.options);
  await assert.rejects(second.ready, code("ownership"));
  await second.close();
  assert.equal(f.state.closeCalls, 0);
  assert.equal((await first.read()).readings[0].spo2, 97);
  await first.close();
  assert.equal(f.state.closeCalls, 1);
});
test("concurrent operation fails busy without interrupting owner; abort rejects pending read", async () => {
  const f = fixture(),
    abort = new AbortController(),
    c = createViatom({ ...f.options, signal: abort.signal });
  await c.ready;
  const write = f.link.write;
  let release;
  f.link.write = (bytes) =>
    new Promise((resolve) => {
      release = async () => {
        await write(bytes);
        resolve();
      };
    });
  const read = c.read();
  await new Promise((r) => setTimeout(r, 0));
  await assert.rejects(c.getInfo(), code("busy"));
  assert.equal(c.closed, false);
  abort.abort();
  await assert.rejects(read, code("aborted"));
  await release();
  await c.close();
  assert.equal(f.state.closeCalls, 1);
});
test("corrupt notifications, mismatched command and sequence close the session", async () => {
  for (const kind of ["crc", "command", "sequence"]) {
    const f = fixture(),
      c = createViatom(f.options);
    await c.ready;
    const write = f.link.write;
    f.link.write = async (bytes) => {
      const r = reply(
        "oxy2",
        kind === "command" ? 0 : bytes[1],
        kind === "sequence" ? 99 : bytes[4],
        live(),
      );
      if (kind === "crc") r[r.length - 1] ^= 1;
      f.state.notifications(r);
    };
    await assert.rejects(
      c.read(),
      code(kind === "crc" ? "format" : "ownership"),
    );
    await c.close();
    assert.equal(f.state.closeCalls, 1);
    f.link.write = write;
  }
});
