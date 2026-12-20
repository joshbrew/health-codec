import test from "node:test";
import assert from "node:assert/strict";
import * as pf from "../dist/local/viatom/pf10aw1.js";
import * as classic from "../dist/local/viatom/pf-pod.js";
import * as all from "../dist/local/viatom.js";
import { createHealthApi } from "../dist/api/index.js";
import { crc, reply, gattFixture } from "./fixtures/viatom.mjs";
import {
  pf10Peer,
  pf10Info,
  pf10Config,
  pf10Parameters,
  pf10File,
  pf10Policy,
} from "./fixtures/viatom-pf10aw1.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));
test("five exact A5 model policies are distinct from classic PF/POD and share aggregate/error identity", () => {
  assert.strictEqual(pf.createViatomPf10Aw1, all.createViatomPf10Aw1);
  assert.strictEqual(pf.ViatomError, classic.ViatomError);
  assert.deepEqual(pf.viatomPf10Aw1Profiles, {
    "PF-10AW-1": 123,
    "PF-10BWS": 126,
    "SA10AW-PU": 133,
    "PF10BW-VE": 134,
    "PF10AW-ME": 181,
  });
  assert.ok(Object.isFrozen(pf.viatomPf10Aw1Profiles));
  assert.equal(
    pf.viatomPf10Aw1Gatt.service,
    "e8fb0001-a14b-98f9-831b-4e2941d01248",
  );
});
test("every sequence and data-access request follows independent CRC/header vectors;unsafe command vocabulary rejects", () => {
  for (let sequence = 0; sequence < 256; sequence++)
    for (const command of [0, 225, 228, 241, 244]) {
      const b = [165, command, command ^ 255, 0, sequence, 0, 0];
      assert.deepEqual(
        [...pf.encodeViatomPf10Aw1Request(command, sequence)],
        [...b, crc(b)],
      );
    }
  for (const command of [1, 7, 0xe2, 0xee, 0xff])
    assert.throws(() => pf.encodeViatomPf10Aw1Request(command));
  assert.throws(() => pf.encodeViatomPf10Aw1Request(2, 0, Uint8Array.of(2)));
  assert.throws(() =>
    pf.encodeViatomPf10Aw1Request(242, 0, new Uint8Array(20)),
  );
  const raw = reply("pf10aw1", 4, 255, pf10Parameters());
  for (let i = 0; i <= raw.length; i++) {
    const d = pf.createViatomPf10Aw1Decoder(),
      out = [
        ...(i ? d.push(raw.slice(0, i)) : []),
        ...(i < raw.length ? d.push(raw.slice(i)) : []),
      ];
    assert.equal(out[0].family, "pf10aw1");
    assert.deepEqual(out[0].raw, raw);
    assert.equal(d.bufferedBytes, 0);
  }
  const broken = raw.slice();
  broken[broken.length - 1] ^= 1;
  assert.throws(() => pf.createViatomPf10Aw1Decoder().push(broken));
});
test("native INFO exposes real fileVersion,UTF-8 serial cap/reserved/extension bytes without Oxy project fields", () => {
  const bytes = pf10Info();
  bytes[37] = 255;
  bytes.set(new TextEncoder().encode("ä"), 38);
  const d = pf.decodeViatomPf10Aw1Info(bytes);
  assert.equal(d.fileVersion, 1);
  assert.equal(d.serialLengthRaw, 255);
  assert.equal(d.serialBytes.length, 18);
  assert.ok(d.serial.startsWith("ä"));
  assert.equal("projectId" in d, false);
  assert.deepEqual(d.reserved18To19, bytes.slice(18, 20));
  assert.deepEqual(d.extensions, bytes.slice(56));
  bytes.fill(0);
  assert.equal(d.raw[17], 1);
  const short = pf10Info().slice(0, 40);
  short[37] = 9;
  assert.throws(() => pf.decodeViatomPf10Aw1Info(short));
});
test("all256 live/config/flags/wave byte values retain exact native fields and unknown code views", () => {
  for (let n = 0; n < 256; n++) {
    const r = pf.decodeViatomPf10Aw1Live(4, Uint8Array.of(n, n, n, n, n, 165)),
      w = pf.decodeViatomPf10Aw1Live(5, Uint8Array.of(n, n, n, n, n, 165));
    assert.equal(r.spo2, n);
    assert.equal(r.pulseRate, n);
    assert.equal(r.perfusionIndexPercent, n / 10);
    assert.equal(r.probeOff, !!(n & 2));
    assert.equal(r.batteryQuarter, n >>> 6);
    assert.equal(r.validity, "not-specified");
    assert.equal(w.sourceSamples[0], n);
    assert.equal(w.samples[0], n & 127);
    assert.equal(w.sdkInvertedSamples[0], 127 - (n & 127));
    assert.equal(w.highBits[0], n >>> 7);
    assert.equal(w.sampleRateHz, null);
    const bytes = pf10Config();
    bytes.fill(n, 0, 9);
    bytes[17] = n;
    const c = pf.decodeViatomPf10Aw1Config(bytes);
    assert.equal(c.spo2Low, n);
    assert.equal(c.alarmEnabled, n === 1);
    assert.equal(c.beepEnabled, n === 1);
    assert.equal(c.bleEnabled, n === 1);
    assert.equal(c.utcRaw, n);
    assert.equal(c.sdkUtcSigned, n >= 128 ? n - 256 : n);
    assert.deepEqual(c.reserved9To16, bytes.slice(9, 17));
    assert.deepEqual([...c.extensions], [165]);
  }
  for (const [command, n] of [
    [4, 4],
    [5, 4],
    [6, 3],
  ])
    assert.throws(() => pf.decodeViatomPf10Aw1Live(command, new Uint8Array(n)));
  assert.throws(() => pf.decodeViatomPf10Aw1Config(new Uint8Array(17)));
});
test("all65536 native duration words survive status modes2/3;other modes retain independent bytes", () => {
  for (let n = 0; n < 65536; n++)
    for (const mode of [1, 2, 3, 255]) {
      const s = pf.decodeViatomPf10Aw1Live(
        6,
        Uint8Array.of(mode, 255, n & 255, n >>> 8),
      );
      assert.equal(s.parameter1, mode === 2 || mode === 3 ? n : n & 255);
      assert.equal(s.parameter2Raw, n >>> 8);
      assert.equal(s.step, null);
    }
});
test("all five model setups pin full INFO,snapshot settings,and structural GATT uses only the selected service", async () => {
  for (const model of Object.keys(pf.viatomPf10Aw1Profiles)) {
    const p = pf10Peer({ model }),
      g = gattFixture("oxy2", pf.viatomPf10Aw1Gatt, { peer: p }),
      c = pf.createViatomPf10Aw1(g.options);
    p.options.expectedInfoPayload.fill(0);
    await c.ready;
    assert.deepEqual(
      p.requests.map((r) => r[1]),
      [225],
    );
    assert.equal(c.metadata().model, model);
    assert.equal(c.metadata().automaticClockSync, false);
    assert.deepEqual(g.requested, [
      pf.viatomPf10Aw1Gatt.service,
      pf.viatomPf10Aw1Gatt.command,
      pf.viatomPf10Aw1Gatt.response,
    ]);
    await c.close();
  }
  const p = pf10Peer();
  p.link.maxWriteBytes = 1;
  const c = pf.createViatomPf10Aw1(p.options);
  await c.ready;
  await c.setStreaming("wave", true);
  assert.ok(p.writes.every((w) => w.length === 1));
  await c.close();
});
test("identity mismatch rejects before streams;counter policy rejects unowned replies or preserves explicit native counters", async () => {
  const p = pf10Peer();
  p.options.expectedInfoPayload[18] ^= 1;
  const c = pf.createViatomPf10Aw1({ ...p.options, streams: { wave: true } });
  await assert.rejects(c.ready, (e) => e.code === "ownership");
  assert.deepEqual(
    p.requests.map((r) => r[1]),
    [225],
  );
  await c.close();
  for (const policy of ["echo-request", "preserve"]) {
    const p = pf10Peer({
        respond: () => ({ sequence: 255, payload: pf10Info() }),
      }),
      c = pf.createViatomPf10Aw1({ ...p.options, responseCounter: policy });
    if (policy === "preserve") {
      await c.ready;
      assert.equal(c.metadata().infoResponse.sequence, 255);
    } else await assert.rejects(c.ready, (e) => e.code === "ownership");
    await c.close();
  }
});
test("read-only config/battery/list plus explicit feed ACKs retain every known and unknown field", async () => {
  const p = pf10Peer(),
    c = pf.createViatomPf10Aw1({
      ...p.options,
      streams: { parameters: true, wave: false },
    });
  await c.ready;
  assert.deepEqual(
    p.requests.map((r) => r[1]),
    [225, 2, 3],
  );
  assert.equal((await c.getConfig()).data.sdkUtcSigned, -1);
  assert.equal((await c.getBattery()).data.millivolts, 65535);
  const list = await c.listFiles();
  assert.equal(list.data.count, 2);
  assert.equal(list.data.entries[0].requestName, "rec-1");
  assert.equal(list.data.entries[1].requestName, null);
  assert.ok(list.data.entries[1].utf8.startsWith("ä"));
  assert.equal((await c.setStreaming("wave", true)).data.enabled, true);
  await c.close();
  const short = Uint8Array.of(2, ...new Uint8Array(16));
  assert.throws(() => pf.decodeViatomPf10Aw1FileList(short));
});
test("common live getters and ring preserve byte-wide pulse,PPG high bits,host clocks and raw native statuses", async () => {
  const p = pf10Peer(),
    d = createHealthApi({
      ox: pf.viatomPf10Aw1Device(
        {
          oxygenSaturation: true,
          heartRate: true,
          ppg: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    }).device("ox");
  await d.start({});
  assert.equal((await d.getProfile()).data.profile.profile, "pf10aw1-sdk139");
  p.emit(4, pf10Parameters());
  const o = await d.getOxygenSaturation();
  assert.equal(o.data.oxygenSaturation.parameters.pulseRate, 255);
  assert.equal(o.raw.clockBasis, "host-receipt");
  p.emit(4, pf10Parameters(0));
  const h = await d.getHeartRate();
  assert.deepEqual([...h.data.heartRate.values], [0]);
  assert.equal(h.data.heartRate.validity, "not-specified");
  p.emit(5, Uint8Array.of(255, 128, 0, 1, 127, 165));
  const w = await d.getPpg();
  assert.deepEqual([...w.data.ppg.sdkInvertedSamples], [0, 127, 127, 126, 0]);
  assert.equal(w.data.ppg.startIndex, 0);
  p.emit(6, Uint8Array.of(2, 1, 255, 255), 99, 72);
  const e = await d.getEvents();
  assert.equal(e.raw.data.parameter1, 65535);
  assert.equal(e.raw.frame.status, 72);
  assert.equal(e.raw.frame.sequence, 99);
  assert.equal("specific" in d, false);
  await d.disconnect();
  const q = pf10Peer(),
    c = pf.createViatomPf10Aw1({ ...q.options, maxBufferedFrames: 1 });
  await c.ready;
  for (let i = 0; i < 10; i++) {
    q.emit(5, new Uint8Array(5));
    assert.equal((await c.read()).waveStartIndex, i * 5);
    assert.equal(await c.read(), null);
  }
  await c.close();
});
test("file transfers use absolute offsets,await callbacks and END;live pushes can interleave without stealing replies", async () => {
  const p = pf10Peer({
      respond: ({ command, emit }) => {
        if (command === 243) emit(4, pf10Parameters());
      },
    }),
    c = pf.createViatomPf10Aw1(p.options);
  await c.ready;
  const offsets = [],
    file = await c.readFile("rec-1", {
      onChunk: async (chunk) => {
        await tick();
        offsets.push(chunk.offset);
        assert.ok(chunk.raw.payload instanceof Uint8Array);
      },
    });
  assert.deepEqual(file.bytes, p.file);
  assert.deepEqual(offsets, [0, 7, 14, 21, 28, 35, 42, 49, 56, 63]);
  assert.equal(file.end.command, 244);
  assert.equal(file.complete, true);
  assert.equal(c.stats().queuedFrames, 10);
  assert.equal((await c.read()).data.pulseRate, 255);
  const close = await c.close();
  assert.equal(close.fileReadClosed, true);
  assert.equal(close.discardedFrames, 9);
});
test("stored header/trailer retain u32 values,unadjusted seconds,reserved fields and declaration mismatches", () => {
  const bytes = pf10File(undefined, 0xffffffff),
    r = pf.openViatomPf10Aw1Recording(bytes, pf10Policy),
    m = r.profile();
  assert.equal(m.startSecondsRaw, 0xf1234567);
  assert.equal(m.checksumRaw, 0xffffffff);
  assert.equal(m.sdkDeclaredSizeSigned, -1);
  assert.equal(m.declaredSizeMatchesRecords, false);
  assert.equal(m.records, 3);
  assert.equal(m.channelTypeRaw, 255);
  assert.equal(m.checksumValidation, "not-established");
  m.header.fill(0);
  assert.equal(r.profile().header[0], 7);
  bytes.fill(0);
  assert.deepEqual([...r.readBlock().pulseRate], [70, 255, 0]);
  assert.equal(r.readBlock().done, true);
  r.close();
  assert.throws(() => r.bytes());
  assert.throws(() => r.readBlock());
  for (const extra of [
    { expectedVersion: 8 },
    { expectedFileType: 3 },
    { expectedDeviceModel: 123 },
    { expectedMagic: 0 },
  ])
    assert.throws(() =>
      pf.openViatomPf10Aw1Recording(pf10File(), { ...pf10Policy, ...extra }),
    );
  assert.throws(() =>
    pf.openViatomPf10Aw1Recording(pf10File().slice(1), pf10Policy),
  );
  assert.throws(() =>
    pf.openViatomPf10Aw1Recording(pf10File(), {
      ...pf10Policy,
      checksum: "verify",
    }),
  );
});
test("every stored byte pair remains unsigned and finite without whole-recording channel allocation", () => {
  const pairs = Array.from({ length: 65536 }, (_, n) => [n >>> 8, n & 255]),
    r = pf.openViatomPf10Aw1Recording(pf10File(pairs), pf10Policy);
  let at = 0;
  while (at < 65536) {
    const block = r.readBlock(4096);
    for (let i = 0; i < block.count; i++, at++) {
      assert.equal(block.oxygenSaturation[i], at >>> 8);
      assert.equal(block.pulseRate[i], at & 255);
    }
    assert.equal(block.done, at === 65536);
  }
  assert.equal(r.readBlock().count, 0);
  r.close();
});
test("compact native finite acquisition requires END and clean close and exposes one correlated stored cursor", async () => {
  const p = pf10Peer(),
    d = createHealthApi({
      rec: pf.viatomPf10Aw1RecordingDevice(
        { oxygenSaturation: true, heartRate: true, profile: true },
        {
          ...pf10Policy,
          source: p.options.source,
          native: { ...p.options, fileName: "rec-1" },
          batchRecords: 2,
        },
      ),
    }).device("rec");
  await d.start({});
  assert.equal(p.state.closeCalls, 1);
  const c = d.api.connection(),
    receipt = c.acquisition();
  assert.equal(receipt.download.complete, true);
  assert.equal(receipt.close.fileReadClosed, true);
  assert.equal(receipt.metadata.model, "PF-10AW-1");
  assert.equal((await d.getProfile()).data.profile.records, 3);
  assert.deepEqual(
    [...(await d.getOxygenSaturation()).data.oxygenSaturation.values],
    [98, 0],
  );
  assert.deepEqual([...(await d.getHeartRate()).data.heartRate.values], [0]);
  let remaining = 0;
  for await (const _ of d.stream("heartRate")) remaining++;
  assert.equal(remaining, 0);
  await d.disconnect();
  for (const fault of ["end", "close"]) {
    const p = pf10Peer({
      forced: fault === "close",
      respond: ({ command }) =>
        command === 244 && fault === "end"
          ? { status: 0, payload: new Uint8Array() }
          : undefined,
    });
    const d = createHealthApi({
      rec: pf.viatomPf10Aw1RecordingDevice(
        { heartRate: true },
        {
          ...pf10Policy,
          source: p.options.source,
          native: { ...p.options, fileName: "rec-1" },
        },
      ),
    }).device("rec");
    await assert.rejects(d.start({}));
    await d.disconnect();
  }
});
test("bad transfer size/empty data/chunk budgets fail without partial-success recordings", async () => {
  for (const fault of ["size", "empty", "chunks"]) {
    const p = pf10Peer({
        respond: ({ command }) =>
          command === 242 && fault === "size"
            ? { payload: Uint8Array.of(255, 255, 255, 127) }
            : command === 243 && fault === "empty"
              ? new Uint8Array()
              : undefined,
      }),
      c = pf.createViatomPf10Aw1(p.options);
    await c.ready;
    await assert.rejects(
      c.readFile("rec-1", { maxChunks: fault === "chunks" ? 1 : 100 }),
    );
    assert.equal((await c.close()).forced, false);
  }
});
test("malformed/CRC/overflow/unsolicited query/status faults and cancellation close the selected session", async () => {
  for (const fault of ["short", "crc", "overflow", "identity", "status"]) {
    const p = pf10Peer({
        respond: ({ command }) =>
          fault === "status" && command === 0
            ? { status: 0, payload: pf10Config() }
            : undefined,
      }),
      c = pf.createViatomPf10Aw1({ ...p.options, maxBufferedFrames: 1 });
    await c.ready;
    if (fault === "short") p.emit(4, new Uint8Array(4));
    if (fault === "crc") {
      const b = reply("pf10aw1", 4, 0, pf10Parameters());
      b[b.length - 1] ^= 1;
      p.emitRaw(b);
    }
    if (fault === "overflow") {
      p.emit(4, pf10Parameters());
      p.emit(4, pf10Parameters());
    }
    if (fault === "identity") p.emit(225, pf10Info());
    if (fault === "status")
      await assert.rejects(c.getConfig(), (e) => e.code === "device");
    else {
      await tick();
      await assert.rejects(c.read());
    }
    assert.equal((await c.close()).forced, false);
  }
  const a = new AbortController(),
    p = pf10Peer({ respond: () => ({ noReply: true }) }),
    c = pf.createViatomPf10Aw1({ ...p.options, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(c.ready);
  assert.equal((await c.close()).forced, false);
});
test("exclusive requests,deadlines and cross-family quarantine retain canonical connection ownership", async () => {
  const p = pf10Peer({
      respond: ({ command }) => (command === 0 ? { noReply: true } : undefined),
    }),
    c = pf.createViatomPf10Aw1({ ...p.options, timeoutMs: 20 });
  await c.ready;
  const q = c.getConfig();
  await tick();
  await assert.rejects(c.getBattery(), (e) => e.code === "busy");
  await assert.rejects(q, (e) => e.code === "deadline");
  await c.close();
  const p2 = pf10Peer(),
    first = pf.createViatomPf10Aw1(p2.options);
  await first.ready;
  const second = all.createViatomPf10Aw1(p2.options);
  await assert.rejects(second.ready, (e) => e.code === "ownership");
  await second.close();
  assert.equal(p2.state.closeCalls, 0);
  p2.link.close = async () => ({ forced: true });
  await first.close();
  const retry = pf.createViatomPf10Aw1(p2.options);
  await assert.rejects(retry.ready, (e) => e.code === "ownership");
  await retry.close();
});
test("wrong model,missing identity/counter and invalid bounds fail before I/O", () => {
  const p = pf10Peer();
  for (const extra of [
    { model: "PF-10AW1" },
    { model: "POD-1" },
    { profile: "pf-pod-sdk139" },
    { expectedInfoPayload: new Uint8Array(37) },
    { responseCounter: undefined },
    { maxPayloadBytes: 37 },
    { maxBufferedFrames: 4097 },
    { streams: { wave: 1 } },
  ])
    assert.throws(() => pf.createViatomPf10Aw1({ ...p.options, ...extra }));
  assert.equal(p.requests.length, 0);
});
test("aborting an awaited file observer cannot expose a partial recording or claim a native END", async () => {
  const a = new AbortController(),
    p = pf10Peer(),
    c = pf.createViatomPf10Aw1(p.options);
  await c.ready;
  await assert.rejects(
    c.readFile("rec-1", {
      signal: a.signal,
      onChunk: async () => {
        a.abort();
        await tick();
      },
    }),
    (e) => e.code === "aborted",
  );
  const close = await c.close();
  assert.equal(close.forced, false);
  assert.equal(close.fileReadClosed, false);
  assert.equal(
    p.requests.some((r) => r[1] === 244),
    false,
  );
});
