import test from "node:test";
import assert from "node:assert/strict";
import * as si from "../dist/local/viatom/oxy-si.js";
import * as all from "../dist/local/viatom.js";
import { createViatomS3 } from "../dist/local/viatom/oxy-s3.js";
import { createHealthApi } from "../dist/api/index.js";
import { openCommandGattChannels } from "../dist/local/command-gatt.js";
import { siPeer, siGattFixture } from "./fixtures/viatom-oxy-si.mjs";
import { info, reply, crc } from "./fixtures/viatom.mjs";
import { s3Payload, allS3Streams } from "./fixtures/viatom-oxy-s3.mjs";
const tick = () => new Promise((r) => setTimeout(r, 0));
test("shared multi-channel close publishes its lifetime before native callbacks can reenter", async () => {
  const g = siGattFixture(),
    a = new AbortController();
  let link,
    reentered,
    closes = 0;
  g.gatt.close = async () => {
    closes++;
    if (!reentered) reentered = link.close();
    g.gatt.connected = false;
  };
  link = openCommandGattChannels(
    {
      device: g.device,
      expectedDeviceId: g.device.id,
      Error: si.ViatomError,
      channels: [
        { id: "classic", protocol: si.viatomSiGatt.classic },
        { id: "automatic", protocol: si.viatomSiGatt.automatic },
      ],
    },
    a.signal,
    () => {},
  );
  await link.ready;
  const close = link.close();
  assert.equal((await close).forced, false);
  assert.strictEqual(reentered, close);
  assert.equal(closes, 2);
  assert.equal(link.closed, true);
});
test("every classic/automatic split pair stays independent,including coalesced automatic replies and bounded headers", () => {
  const a = reply("oxy", 29, 0, info("oxy2")),
    b = reply("oxy2", 19, 7, s3Payload(19));
  for (let i = 1; i < a.length; i++)
    for (let j = 1; j < b.length; j++) {
      const d = si.createViatomSiDecoder();
      assert.equal(d.push(a.slice(0, i), "classic").length, 0);
      assert.equal(d.push(b.slice(0, j), "automatic").length, 0);
      assert.equal(d.push(b.slice(j), "automatic")[0].command, 19);
      assert.equal(d.push(a.slice(i), "classic")[0].command, 29);
      assert.equal(d.bufferedBytes, 0);
    }
  const d = si.createViatomSiDecoder(),
    both = Uint8Array.of(...b, ...b);
  assert.equal(d.push(both, "automatic").length, 2);
  const limited = si.createViatomSiDecoder(38);
  assert.throws(
    () => limited.push(a, "classic"),
    (e) => e.code === "capacity",
  );
});
test("three exact model selections keep canonical factories and dual transport/provenance types", async () => {
  assert.strictEqual(si.createViatomSi, all.createViatomSi);
  assert.strictEqual(si.ViatomError, all.ViatomError);
  assert.ok(Object.isFrozen(si.viatomSiProfiles));
  assert.deepEqual(si.viatomSiProfiles, {
    "Si PO6": 120,
    "Si PO2": 130,
    "Si PO4": 174,
  });
  for (const [model, id] of Object.entries(si.viatomSiProfiles)) {
    const p = siPeer({ model }),
      c = si.createViatomSi(p.options);
    await c.ready;
    const m = c.metadata();
    assert.equal(m.model, model);
    assert.equal(m.sdkModelId, id);
    assert.equal(m.family, "oxy-si");
    assert.equal(m.info.headerProfile, "oxy-si-info38-sdk139");
    assert.equal(m.infoResponse.transportChannel, "classic");
    assert.equal(
      m.infoResponse.commandAssociation,
      "sole-classic-info-request",
    );
    assert.equal(m.infoResponse.raw[0], 85);
    assert.equal(m.infoResponse.command, 29);
    await c.close();
  }
});
test("selected requests encode AA1D packet0 versus A510 masks without arbitrary commands or classic counter drift", () => {
  const a = si.encodeViatomSiRequest(29, 0);
  assert.deepEqual([...a.slice(0, -1)], [170, 29, 226, 0, 0, 0, 0]);
  assert.equal(a.at(-1), crc(a.slice(0, -1)));
  for (let n = 0; n < 16; n++) {
    const b = si.encodeViatomSiRequest(16, 254, Uint8Array.of(n));
    assert.deepEqual([...b.slice(0, -1)], [165, 16, 239, 0, 254, 1, 0, n]);
    assert.equal(b.at(-1), crc(b.slice(0, -1)));
  }
  for (const [cmd, seq, body] of [
    [29, 1, new Uint8Array()],
    [225, 0, new Uint8Array()],
    [29, 0, Uint8Array.of(1)],
    [16, 0, Uint8Array.of(16)],
    [16, 255, Uint8Array.of(0)],
  ])
    assert.throws(() => si.encodeViatomSiRequest(cmd, seq, body));
});
test("independent channel decoders retain interleaved partials and preserve complete original frames/status/counters", () => {
  const d = si.createViatomSiDecoder(),
    a = reply("oxy", 29, 0, info("oxy2")),
    b = reply("oxy2", 19, 99, s3Payload(19), 0);
  assert.deepEqual(d.push(a.slice(0, 12), "classic"), []);
  assert.deepEqual(d.push(b.slice(0, 5), "automatic"), []);
  assert.deepEqual(d.bufferedByChannel, { classic: 12, automatic: 5 });
  const [optical] = d.push(b.slice(5), "automatic");
  assert.equal(optical.command, 19);
  assert.equal(optical.status, 0);
  assert.equal(optical.sequence, 99);
  assert.equal(optical.transportChannel, "automatic");
  assert.equal(optical.commandAssociation, "native-command");
  assert.deepEqual(optical.raw, b);
  const [identity] = d.push(a.slice(12), "classic");
  assert.equal(identity.command, 29);
  assert.equal(identity.commandAssociation, "sole-classic-info-request");
  assert.deepEqual(identity.raw, a);
  assert.equal(d.bufferedBytes, 0);
  assert.throws(() => d.push(a, "automatic"));
  assert.throws(
    () => d.push(a, "classic"),
    (e) => e.code === "closed",
  );
  d.reset();
  assert.equal(d.push(a, "classic").length, 1);
});
test("missing/wrong provenance tags and corrupt frames fail closed rather than guessing a shared byte stream", () => {
  for (const tag of [undefined, "default", "ble", 0]) {
    const d = si.createViatomSiDecoder();
    assert.throws(() => d.push(reply("oxy", 29, 0, info("oxy2")), tag));
    assert.throws(
      () => d.push(new Uint8Array(1), "classic"),
      (e) => e.code === "closed",
    );
  }
  const d = si.createViatomSiDecoder(),
    b = reply("oxy2", 20, 0, s3Payload(20));
  b[b.length - 1] ^= 1;
  assert.throws(
    () => d.push(b, "automatic"),
    (e) => e.code === "format",
  );
});
test("one structural GATT connection acquires both exact pairs,subscribes both,and routes each request to its true write characteristic", async () => {
  const p = siPeer(),
    g = siGattFixture(p),
    { openLink, ...options } = p.options,
    c = si.createViatomSi({
      ...options,
      device: g.device,
      streams: allS3Streams(),
    });
  await c.ready;
  assert.equal(g.state.connects, 1);
  assert.deepEqual(
    g.calls.filter((x) => x[0] === "service").map((x) => x[2]),
    [si.viatomSiGatt.classic.service, si.viatomSiGatt.automatic.service],
  );
  assert.deepEqual(
    g.calls.filter((x) => x[0] === "notify").map((x) => x[1]),
    ["classic", "automatic"],
  );
  assert.deepEqual(
    p.requests.map((r) => [r.channel, r.command, r.sequence]),
    [
      ["classic", 29, 0],
      ["automatic", 16, 0],
    ],
  );
  assert.equal(p.requests[1].payload[0], 15);
  await c.getInfo();
  await c.setStreaming({
    parameters: false,
    wave: false,
    ppg: false,
    accelerometer: false,
  });
  assert.deepEqual(
    p.requests.slice(2).map((r) => [r.channel, r.command, r.sequence]),
    [
      ["classic", 29, 0],
      ["automatic", 16, 1],
    ],
  );
  const close = await c.close();
  assert.equal(close.forced, false);
  assert.equal(close.nativeAcquisitionStopped, false);
  assert.equal(g.gatt.connected, false);
  assert.ok([...g.listeners.values()].every((s) => s.size === 0));
});
test("partially received classic INFO can overlap complete automatic pushes without premature reads or byte concatenation", async () => {
  const p = siPeer({
      respond: ({ command }) =>
        command === 29 ? { noReply: true } : undefined,
    }),
    c = si.createViatomSi(p.options);
  await tick();
  const id = reply("oxy", 29, 0, info("oxy2"));
  p.emitRaw("classic", id.slice(0, 11));
  p.emit(19);
  assert.equal(c.stats().queuedFrames, 1);
  assert.equal(c.stats().pendingBytes, 11);
  let ready = false;
  void c.ready.then(() => (ready = true));
  await tick();
  assert.equal(ready, false);
  p.emitRaw("classic", id.slice(11));
  await c.ready;
  const r = await c.read();
  assert.equal(r.data.kind, "ppg");
  assert.equal(r.frame.transportChannel, "automatic");
  assert.equal(r.receivedTimeMs, 1234567890000);
  assert.equal(r.clockBasis, "host-receipt");
  await c.close();
});
test("interleaved A5 pushes and native mask ACKs preserve complete data and per-feed row indexes", async () => {
  const p = siPeer({
      respond: ({ command }) => {
        if (command === 16) for (const cmd of [17, 18, 19, 20]) p.emit(cmd);
      },
    }),
    c = si.createViatomSi({ ...p.options, streams: allS3Streams() });
  await c.ready;
  assert.equal(c.stats().queuedFrames, 4);
  const rows = [];
  for (let i = 0; i < 4; i++) rows.push(await c.read());
  assert.deepEqual(
    rows.map((r) => r.data.kind),
    ["parameters", "wave", "ppg", "accelerometer"],
  );
  assert.equal(rows[0].data.pulseRate, 65535);
  assert.equal(rows[0].data.sleep.startTimestampRaw, 2147483648);
  assert.equal(rows[2].data.infrared[0], 4294967295);
  assert.equal(rows[3].data.x[0], -32768);
  p.emit(19);
  assert.equal((await c.read()).startIndex, 2);
  assert.equal(c.stats().retainedBytes, 0);
  await c.close();
});
test("stable binary identity allows volatile fields to change and rejects serial/version drift before enabling feeds", async () => {
  const p = siPeer({
      respond: ({ command }) => {
        if (command === 29) {
          const b = info("oxy2");
          b[24] ^= 1;
          b[31] = 254;
          b[33] = 99;
          return b;
        }
      },
    }),
    c = si.createViatomSi(p.options);
  await c.ready;
  assert.equal((await c.getInfo()).data.raw[33], 99);
  await c.close();
  for (const at of [0, 1, 5, 9, 17, 20, 22, 37, 38]) {
    const p = siPeer({
        respond: ({ command }) => {
          if (command === 29) {
            const b = info("oxy2");
            b[at] ^= 1;
            return b;
          }
        },
      }),
      c = si.createViatomSi({ ...p.options, streams: allS3Streams() });
    await assert.rejects(c.ready);
    assert.deepEqual(
      p.requests.map((r) => r.command),
      [29],
    );
    await c.close();
  }
});
test("classic status0/packet0 and A5 status1/counter policies are separate;A5 cannot spoof a pending classic INFO", async () => {
  for (const extra of [
    { status: 1 },
    { sequence: 1 },
    { channel: "automatic", status: 1 },
  ]) {
    const p = siPeer({
        respond: ({ command }) =>
          command === 29 ? { payload: info("oxy2"), ...extra } : undefined,
      }),
      c = si.createViatomSi({ ...p.options, responseCounter: "preserve" });
    await assert.rejects(c.ready);
    await c.close();
  }
  for (const responseCounter of ["echo-request", "preserve"]) {
    const p = siPeer({
        respond: ({ command }) =>
          command === 16 ? { sequence: 99 } : undefined,
      }),
      c = si.createViatomSi({ ...p.options, responseCounter });
    await c.ready;
    if (responseCounter === "preserve")
      assert.equal((await c.setStreaming(allS3Streams())).frame.sequence, 99);
    else
      await assert.rejects(
        c.setStreaming(allS3Streams()),
        (e) => e.code === "ownership",
      );
    await c.close();
  }
});
test("both required services are acquired before INFO;missing secondary discovery cleans the whole lease", async () => {
  const p = siPeer(),
    g = siGattFixture(p, { missingChannel: "automatic" }),
    { openLink, ...options } = p.options,
    c = si.createViatomSi({ ...options, device: g.device });
  await assert.rejects(c.ready);
  await c.close();
  assert.equal(p.requests.length, 0);
  assert.equal(g.gatt.connected, false);
  assert.ok([...g.listeners.values()].every((s) => s.size === 0));
  const g2 = siGattFixture(),
    c2 = si.createViatomSi({ ...options, device: g2.device });
  await c2.ready;
  await c2.close();
});
test("late native connect and abort fence ownership until settlement,then permit a new selected session", async () => {
  let release;
  const wait = new Promise((r) => (release = r)),
    p = siPeer(),
    g = siGattFixture(p, { connectWait: wait }),
    { openLink, ...options } = p.options,
    a = new AbortController(),
    c = si.createViatomSi({ ...options, device: g.device, signal: a.signal });
  await tick();
  a.abort();
  await assert.rejects(c.ready);
  const closing = c.close(),
    other = createViatomS3({
      ...options,
      device: g.device,
      profile: "oxy-s3-sdk139-plaintext",
      model: "BBSM S3",
    });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  release();
  await closing;
  assert.equal(g.gatt.connected, false);
  const fresh = siGattFixture(),
    next = si.createViatomSi({ ...options, device: fresh.device });
  await next.ready;
  await next.close();
});
test("abort while second subscription is pending removes listeners on both channels and releases the connection", async () => {
  let release;
  const wait = new Promise((r) => (release = r)),
    p = siPeer(),
    g = siGattFixture(p, { notifyWait: wait }),
    { openLink, ...options } = p.options,
    a = new AbortController(),
    c = si.createViatomSi({ ...options, device: g.device, signal: a.signal });
  await tick();
  a.abort();
  release();
  await assert.rejects(c.ready);
  await c.close();
  assert.ok([...g.listeners.values()].every((s) => s.size === 0));
  assert.equal(g.gatt.connected, false);
});
test("cross-profile selected-device ownership,disconnect and queue budgets remain bounded across both channels", async () => {
  const p = siPeer(),
    g = siGattFixture(p),
    { openLink, ...options } = p.options,
    c = si.createViatomSi({
      ...options,
      device: g.device,
      maxBufferedFrames: 1,
    });
  await c.ready;
  const other = createViatomS3({
    ...options,
    device: g.device,
    profile: "oxy-s3-sdk139-plaintext",
    model: "BBSM S3",
  });
  await assert.rejects(other.ready, (e) => e.code === "ownership");
  await other.close();
  assert.equal(g.gatt.connected, true);
  p.emit(19);
  p.emit(20);
  await tick();
  assert.equal(c.closed, true);
  await c.close();
  assert.equal(c.stats().retainedBytes, 0);
  const q = siPeer(),
    h = siGattFixture(q),
    d = si.createViatomSi({ ...options, device: h.device });
  await d.ready;
  h.device.dispatchEvent(new Event("gattserverdisconnected"));
  await tick();
  assert.equal(d.closed, true);
  await d.close();
  assert.ok([...h.listeners.values()].every((s) => s.size === 0));
});
test("common getters retain concrete model/ID,raw optical/XYZ/sleep and original channel provenance", async () => {
  const p = siPeer({ model: "Si PO4" }),
    d = createHealthApi({
      si: si.viatomSiDevice(
        {
          ppg: "raw-optical",
          accelerometer: true,
          sleep: true,
          heartRate: true,
          events: true,
          profile: true,
        },
        p.options,
      ),
    }).device("si");
  assert.equal(p.requests.length, 0);
  await d.start({});
  p.emit(19);
  const paired = await d.getPpg();
  assert.equal(paired.data.ppg.redSdkSigned[0], -2147483648);
  assert.equal(paired.raw.frame.commandAssociation, "native-command");
  p.emit(20);
  assert.equal((await d.getAccelerometer()).data.accelerometer.x[0], -32768);
  p.emit(17);
  assert.equal((await d.getSleep()).data.sleep.startTimestampRaw, 2147483648);
  p.emit(17);
  assert.equal((await d.getHeartRate()).data.heartRate.values[0], 65535);
  p.emit(20);
  assert.equal(
    (await d.getEvents()).data.events.raw[0].frame.transportChannel,
    "automatic",
  );
  assert.equal((await d.getProfile()).data.profile.sdkModelId, 174);
  assert.deepEqual(
    p.requests.map((r) => r.command),
    [29],
  );
  await d.disconnect();
});
test("small injected host writes are reassembled by provider while source labels remain required", async () => {
  const p = siPeer({ maxWriteBytes: 1 }),
    c = si.createViatomSi({ ...p.options, streams: allS3Streams() });
  await c.ready;
  assert.deepEqual(
    p.requests.map((r) => r.command),
    [29, 16],
  );
  await c.close();
  const q = siPeer({
      respond: ({ command }) => {
        if (command === 29) {
          queueMicrotask(() =>
            q.state.receive(reply("oxy", 29, 0, info("oxy2"))),
          );
          return { noReply: true };
        }
      },
    }),
    d = si.createViatomSi(q.options);
  await assert.rejects(d.ready, (e) => e.code === "input");
  await d.close();
});
test("wrong model/profile/bounds/mask reject before I/O and unrequested classic replies are not inferred sensor data", async () => {
  const p = siPeer();
  for (const extra of [
    { model: "BBSM S2" },
    { model: "__proto__" },
    { profile: "oxy-s2-sdk139-plaintext" },
    { maxBufferedBytes: 0 },
    { responseCounter: "guess" },
    { streams: { ppg: true } },
  ])
    assert.throws(() => si.createViatomSi({ ...p.options, ...extra }));
  assert.equal(p.requests.length, 0);
  const c = si.createViatomSi(p.options);
  await c.ready;
  p.emit(29, info("oxy2"), { channel: "classic", sequence: 0 });
  await tick();
  assert.equal(c.closed, true);
  await c.close();
});
