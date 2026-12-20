import test from "node:test";
import assert from "node:assert/strict";
import { createHealthApi } from "../dist/api/index.js";
import {
  createViatom,
  createViatomCheckmeLe,
  viatomCheckmeLeGatt,
  viatomCheckmeLeLogName,
  viatomCheckmeLeLogDevice,
  viatomCheckmeLeRecordingDevice,
} from "../dist/local/viatom.js";
import {
  nativeCheckme,
  nativeCheckmeGatt,
  checkmePins,
  checkmeName,
} from "./fixtures/viatom-checkme-le-native.mjs";
import {
  logKinds,
  logOptions,
  recordOptions,
  checkmeRecording,
} from "./fixtures/viatom-checkme-le.mjs";
import { reply } from "./fixtures/viatom.mjs";
const code = (c) => (e) => e.code === c;
const calendar = {
  year: 2024,
  month: 2,
  day: 29,
  hour: 23,
  minute: 59,
  second: 58,
};
const nativeConfig = (f) => {
  const { source, ...n } = f.options;
  return { source, native: n };
};
test("Checkme LE native startup sends pinned INFO only and returns complete copied metadata", async () => {
  const f = nativeCheckme(),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  assert.deepEqual(
    f.nativeState.commands.map((x) => x.command),
    [20],
  );
  const m = c.metadata();
  assert.equal(m.info.SN, checkmePins.SN);
  assert.equal(m.info.LanguageVer, "en");
  assert.equal(m.info.json.Future.value, 42);
  assert.equal(m.startup, "info-only");
  m.info.raw.fill(0);
  assert.notEqual(c.metadata().info.raw[0], 0);
  const close = await c.close();
  assert.deepEqual(close, {
    forced: false,
    linkClosed: true,
    fileReadClosed: null,
    nativeAcquisitionStopped: false,
  });
  assert.equal(await c.close(), close);
});
for (const key of Object.keys(checkmePins))
  test(`Checkme LE ${key} exact identity pin blocks file access`, async () => {
    const f = nativeCheckme({ info: { [key]: "other" } }),
      c = createViatomCheckmeLe(f.options);
    await assert.rejects(c.ready, code("ownership"));
    await c.close();
    assert.equal(f.nativeState.starts, 0);
  });
test("Checkme LE native files use reset0/incrementing04 counters,NUL names and acknowledged END", async () => {
  const f = nativeCheckme(),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  for (let i = 0; i < 2; i++) {
    const before = f.nativeState.commands.length,
      d = await c.readFile(checkmeName);
    assert.deepEqual(d.bytes, checkmeRecording());
    assert.equal(d.integrity, "unverified");
    assert.equal(d.end.status, 0);
    assert.equal(d.complete, true);
    const calls = f.nativeState.commands.slice(before),
      data = calls.filter((x) => x.command === 4);
    assert.deepEqual(
      data.map((x) => x.counter),
      Array.from({ length: data.length }, (_, i) => i),
    );
    assert.equal(calls[0].payload.at(-1), 0);
    assert.equal(calls.at(-1).counter, 0);
  }
  assert.equal(c.stats().downloads, 2);
  assert.equal((await c.close()).fileReadClosed, true);
});
test("Checkme LE native known logs validate the four original row profiles without07/08/09", async () => {
  const f = nativeCheckme(),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  for (const kind of logKinds) {
    const d = await c.readLog(kind);
    assert.equal(d.name, viatomCheckmeLeLogName(kind));
    assert.equal(d.metadata.records, 3);
    assert.equal(d.metadata.kind, kind);
  }
  assert.equal(
    f.nativeState.commands.some((x) => [7, 8, 9, 22].includes(x.command)),
    false,
  );
  await c.close();
});
test("Checkme LE non-echo replies require explicit preserve policy and remain raw", async () => {
  const f = nativeCheckme({ replyCounter: 54321 }),
    c = createViatomCheckmeLe({ ...f.options, responseCounter: "preserve" });
  await c.ready;
  const d = await c.readFile(checkmeName);
  assert.equal(d.start.sequence, 54321);
  assert.equal(d.end.sequence, 54321);
  await c.close();
  const g = nativeCheckme({ replyCounter: 54321 }),
    bad = createViatomCheckmeLe(g.options);
  await assert.rejects(bad.ready, code("ownership"));
  await bad.close();
});
test("Checkme LE native pins/options are snapshotted and unsupported policy fails before I/O", async () => {
  const f = nativeCheckme(),
    o = { ...f.options, expectedInfo: { ...f.options.expectedInfo } },
    c = createViatomCheckmeLe(o);
  o.expectedInfo.SN = "other";
  await c.ready;
  await c.close();
  for (const patch of [
    { responseCounter: undefined },
    { sizeReplyBytes: 2 },
    { expectedInfo: {} },
    { profile: "auto" },
  ])
    assert.throws(
      () => createViatomCheckmeLe({ ...f.options, ...patch }),
      code("input"),
    );
});
test("Checkme LE native callback backpressure precedes next request and cannot mutate file", async () => {
  const f = nativeCheckme(),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  let resume, entered;
  const start = new Promise((r) => (entered = r)),
    wait = new Promise((r) => (resume = r));
  const p = c.readFile(checkmeName, {
    onChunk: async (chunk) => {
      chunk.raw.payload.fill(0);
      if (chunk.index === 0) {
        entered();
        await wait;
      }
    },
  });
  await start;
  assert.equal(f.nativeState.chunks, 1);
  resume();
  assert.deepEqual((await p).bytes, checkmeRecording());
  await c.close();
});
test("Checkme LE callback error completes protocol cleanup before closing the owned link", async () => {
  const f = nativeCheckme(),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  await assert.rejects(
    c.readFile(checkmeName, {
      onChunk: () => {
        throw Error("fixture");
      },
    }),
  );
  const r = await c.close();
  assert.equal(f.nativeState.ends, 1);
  assert.equal(r.fileReadClosed, true);
  assert.equal(r.linkClosed, true);
});
test("Checkme LE rejects short/zero/oversized chunks and wrong size layout without false completion", async () => {
  for (const opts of [
    { declaredDelta: -1 },
    { declaredDelta: 1 },
    { sizeReplyBytes: 3 },
    { chunkBytes: 0 },
  ]) {
    const f = nativeCheckme(opts),
      c = createViatomCheckmeLe(f.options);
    await c.ready;
    await assert.rejects(c.readFile(checkmeName), code("format"));
    assert.equal(f.nativeState.ends, 1);
    await c.close();
  }
});
test("Checkme LE native download byte/chunk limits close with a true END receipt when possible", async () => {
  for (const opts of [{ maxBytes: 1 }, { maxChunks: 1 }]) {
    const f = nativeCheckme(),
      c = createViatomCheckmeLe(f.options);
    await c.ready;
    await assert.rejects(c.readFile(checkmeName, opts), code("capacity"));
    assert.equal((await c.close()).fileReadClosed, true);
  }
});
test("Checkme LE bad CRC/nonzero END status never produces a completed download", async () => {
  for (const options of [{ badCommand: 4 }, { endStatus: 3 }]) {
    const f = nativeCheckme(options),
      c = createViatomCheckmeLe(f.options);
    await c.ready;
    await assert.rejects(c.readFile(checkmeName));
    assert.equal((await c.close()).fileReadClosed, false);
  }
});
test("Checkme LE empty native list still requires start-size and END acknowledgement", async () => {
  const f = nativeCheckme({ files: { "ecg.dat": new Uint8Array() } }),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  const r = await c.readLog("ecg");
  assert.equal(r.metadata.records, 0);
  assert.equal(r.chunks, 0);
  assert.equal(f.nativeState.ends, 1);
  await c.close();
});
test("Checkme LE explicit binary-calendar validation produces exact SetTIME JSON after pins", async () => {
  const f = nativeCheckme(),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  const r = await c.syncTime(calendar);
  assert.equal(r.text, "2024-02-29,23:59:58");
  assert.equal(r.acknowledgement, "status-zero");
  assert.equal(
    new TextDecoder().decode(f.nativeState.commands.at(-1).payload),
    '{"SetTIME":"2024-02-29,23:59:58"}',
  );
  assert.throws(() => c.syncTime({ ...calendar, year: 2023 }), code("input"));
  await c.close();
});
test("Checkme LE download cancellation rejects a pending reply and preserves uncertain remote-file status", async () => {
  const f = nativeCheckme({ holdCommand: 4 }),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  const abort = new AbortController(),
    p = c.readFile(checkmeName, { signal: abort.signal });
  void p.catch(() => {});
  await new Promise((r) => setTimeout(r, 5));
  abort.abort();
  await assert.rejects(p, code("aborted"));
  const r = await c.close();
  assert.equal(r.fileReadClosed, false);
  assert.equal(r.linkClosed, true);
});
test("Checkme LE native response and whole-download deadlines fail closed", async () => {
  for (const config of [{ holdCommand: 4 }, { holdCommand: 3 }]) {
    const f = nativeCheckme(config),
      c = createViatomCheckmeLe({ ...f.options, timeoutMs: 15 });
    await c.ready;
    await assert.rejects(
      c.readFile(checkmeName, { timeoutMs: 100 }),
      code("deadline"),
    );
    await c.close();
  }
  const f = nativeCheckme(),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  let release;
  const wait = new Promise((r) => (release = r)),
    p = c.readFile(checkmeName, { timeoutMs: 10, onChunk: () => wait });
  void p.catch(() => {});
  await assert.rejects(p, code("deadline"));
  release();
  await c.close();
});
test("Checkme LE shared native link cannot be stolen by another Viatom family", async () => {
  const f = nativeCheckme(),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  const other = createViatom({
    ...f.options,
    family: "oxy",
    expectedSerial: undefined,
    expectedInfo: undefined,
  });
  await assert.rejects(other.ready, code("ownership"));
  await other.close();
  assert.equal(f.link.closed, false);
  await c.close();
});
test("Checkme LE native controls are serialized and unsolicited/partial replies fail closed", async () => {
  const f = nativeCheckme({ holdCommand: 4 }),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  const p = c.readFile(checkmeName);
  void p.catch(() => {});
  await assert.rejects(c.getInfo(), code("busy"));
  await c.close();
  await assert.rejects(p);
  const g = nativeCheckme(),
    other = createViatomCheckmeLe(g.options);
  await other.ready;
  g.state.notifications(reply("oxy", 20, 0, new Uint8Array()));
  assert.equal(other.closed, true);
  await other.close();
});
test("Checkme LE selected granted GATT uses shared UUIDs and disconnects its owned session", async () => {
  const f = nativeCheckmeGatt(viatomCheckmeLeGatt),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  assert.deepEqual((await c.readFile(checkmeName)).bytes, checkmeRecording());
  assert.equal((await c.close()).linkClosed, true);
  assert.equal(f.device.gatt.connected, false);
  assert.ok(f.requested.includes(viatomCheckmeLeGatt.service));
});
test("Checkme LE compact common native workflows preserve pins,receipt and finite getter types", async () => {
  for (const file of [false, true]) {
    const f = nativeCheckme(),
      config = nativeConfig(f),
      d = createHealthApi({
        d: file
          ? viatomCheckmeLeRecordingDevice(
              { ecg: true, heartRate: true, profile: true },
              {
                ...recordOptions,
                ...config,
                native: { ...config.native, fileName: checkmeName },
              },
            )
          : viatomCheckmeLeLogDevice(
              { heartRate: true, profile: true },
              { ...logOptions("daily-check"), ...config },
            ),
      }).device("d");
    config.native.expectedInfo.SN = "other";
    await d.start({
      source: { targetUserId: "other" },
      native: { expectedInfo: { SN: "other" } },
    });
    assert.equal(f.link.closed, true);
    const receipt = d.api.connection().acquisition();
    assert.equal(receipt.close.fileReadClosed, true);
    assert.equal("bytes" in receipt.download, false);
    assert.equal(receipt.metadata.info.SN, checkmePins.SN);
    const r = file ? await d.getEcg() : await d.getHeartRate();
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.raw.source.deviceId, "selected");
    assert.ok(
      (file ? r.data.ecg.values : r.data.heartRate.values) instanceof
        (file ? Int16Array : Uint16Array),
    );
    await d.disconnect();
  }
});
test("Checkme LE compact native acquisition rejects forced cleanup and mutually exclusive sources", async () => {
  const f = nativeCheckme(),
    config = nativeConfig(f);
  f.link.close = async () => ({ forced: true });
  const d = createHealthApi({
    d: viatomCheckmeLeRecordingDevice(
      { ecg: true },
      {
        ...recordOptions,
        ...config,
        native: { ...config.native, fileName: checkmeName },
      },
    ),
  }).device("d");
  await assert.rejects(d.start({}));
  await d.disconnect();
  assert.throws(() =>
    viatomCheckmeLeLogDevice(
      { events: true },
      { ...logOptions("ecg"), ...config, open: () => new Uint8Array() },
    ),
  );
  assert.throws(() =>
    viatomCheckmeLeRecordingDevice(
      { ecg: true },
      { ...recordOptions, ...config },
    ),
  );
});
test("Checkme LE late native provider after open deadline is closed without subscribing or sending INFO", async () => {
  const f = nativeCheckme();
  let release;
  const wait = new Promise((r) => (release = r)),
    c = createViatomCheckmeLe({
      ...f.options,
      openLink: () => wait,
      timeoutMs: 5,
      closeTimeoutMs: 10,
    });
  await assert.rejects(c.ready, code("deadline"));
  const closing = c.close();
  release(f.link);
  await closing;
  await new Promise((r) => setTimeout(r, 1));
  assert.equal(f.link.closed, true);
  assert.equal(f.nativeState.commands.length, 0);
});
test("Checkme LE reentrant close publishes one promise and pending native work prevents a false clean receipt", async () => {
  const f = nativeCheckme(),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  let reentered;
  const original = f.link.close;
  f.link.close = async () => {
    reentered = c.close();
    return original();
  };
  const closing = c.close();
  await closing;
  assert.equal(reentered, closing);
  const g = nativeCheckme(),
    other = createViatomCheckmeLe({ ...g.options, closeTimeoutMs: 10 });
  await other.ready;
  let release, entered;
  const wait = new Promise((r) => (release = r)),
    started = new Promise((r) => (entered = r)),
    write = g.link.write;
  g.link.write = async (b) => {
    await write(b);
    if (b[1] === 4) {
      entered();
      await wait;
    }
  };
  const p = other.readFile(checkmeName);
  void p.catch(() => {});
  await started;
  assert.equal((await other.close()).forced, true);
  release();
  await assert.rejects(p);
});
test("Checkme LE complete reply plus an unsolicited partial frame cannot produce a successful download", async () => {
  const f = nativeCheckme({
      respond: (q) => {
        if (q.command !== 5) return;
        queueMicrotask(() =>
          f.state.notifications(
            Uint8Array.from([...reply("oxy", 5, 0, new Uint8Array()), 85, 0]),
          ),
        );
        return { noReply: true };
      },
    }),
    c = createViatomCheckmeLe(f.options);
  await c.ready;
  await assert.rejects(c.readFile(checkmeName), code("format"));
  assert.equal((await c.close()).fileReadClosed, false);
});
