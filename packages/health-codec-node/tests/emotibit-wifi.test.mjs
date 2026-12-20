import test from "node:test";
import assert from "node:assert/strict";
import { createSocket } from "node:dgram";
import { openEmotiBitWifi, emotiBitWifiDevice } from "../src/emotibit.mjs";
import {
  EmotiBitError,
  decodeEmotiBitPacket,
  encodeEmotiBitHostPacket,
  emotiBitHello,
  emotiBitPong,
} from "health-codec/local/emotibit";
import { createHealthApi } from "health-codec/api";
import {
  startEmotiBitFirmware,
  firmwarePacket,
} from "./emotibit-firmware-fixture.mjs";
const bytes = (s) => new TextEncoder().encode(s),
  text = (b) => new TextDecoder().decode(b),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  code = (c) => (e) => e instanceof EmotiBitError && e.code === c;
const options = (f, extra = {}) => ({
  localAddress: "127.0.0.1",
  device: {
    address: f.address,
    deviceId: f.deviceId,
    advertisingPort: f.advertisingPort,
  },
  timeoutMs: 500,
  closeTimeoutMs: 60,
  pingIntervalMs: 30,
  heartbeatTimeoutMs: 160,
  retryIntervalMs: 30,
  ...extra,
});
const until = async (fn, timeout = 500) => {
  const start = Date.now();
  while (!fn()) {
    if (Date.now() - start > timeout) throw Error("Fixture wait timed out");
    await wait(5);
  }
};
async function fixture(t, o = {}) {
  const f = await startEmotiBitFirmware(o);
  t.after(() => f.close());
  return f;
}
async function opened(t, f, extra = {}) {
  const s = openEmotiBitWifi(options(f, extra));
  t.after(() => s.close());
  await s.ready;
  return s;
}
test("native host packet codec enforces exact headers,ports,commands and safe recording names", () => {
  assert.equal(
    text(
      encodeEmotiBitHostPacket("EC", 65535, 4294967295, [
        "CP",
        "1234",
        "DP",
        "5678",
      ]),
    ),
    "4294967295,65535,4,EC,1,100,CP,1234,DP,5678\n",
  );
  for (const tag of ["HE", "MN", "ML", "MM", "MO", "MH", "RE", "ED"])
    assert.equal(
      decodeEmotiBitPacket(encodeEmotiBitHostPacket(tag, 0, 0)).header
        .dataLength,
      0,
    );
  for (const [tag, payload] of [
    ["RB", ["../escape"]],
    ["RB", ["x\n1,2"]],
    ["EC", ["CP", "0", "DP", "1"]],
    ["PN", ["DP", "65536"]],
    ["AK", ["1", "OTHER"]],
    ["TU", ["2026-10-25"]],
  ])
    assert.throws(() => encodeEmotiBitHostPacket(tag, 0, 0, payload));
  assert.equal(
    decodeEmotiBitPacket(encodeEmotiBitHostPacket("RB", 0, 0, ["trial-1"]))
      .payload,
    "trial-1",
  );
});
test("HH native length anomaly,availability and keyed payloads are checked without reinterpreting packet source bytes", () => {
  const raw = firmwarePacket("HH", ["DP", "-1", "DI", "DEV-1"], 2, 0),
    h = emotiBitHello(decodeEmotiBitPacket(bytes(raw)));
  assert.equal(h.available, true);
  assert.equal(h.dataPort, -1);
  assert.equal(text(h.raw.raw), raw);
  assert.equal(
    emotiBitPong(
      decodeEmotiBitPacket(bytes(firmwarePacket("PO", ["DP", "1234"]))),
    ).dataPort,
    1234,
  );
  for (const payload of [
    ["DP", "-1"],
    ["DP", "-1", "DI", "x", "DP", "1234"],
    ["DP", "-2", "DI", "x"],
  ])
    assert.throws(
      () =>
        emotiBitHello(
          decodeEmotiBitPacket(bytes(firmwarePacket("HH", payload, 1, 0))),
        ),
      code("format"),
    );
});
test("actual three-channel HE/HH→EC→incoming TCP+PO→MN setup preserves raw data and supports clean owned ED", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f);
  assert.equal(s.info().phase, "ready");
  assert.equal(s.info().hello.deviceId, "DEV-1");
  assert.equal(s.info().hello.raw.header.dataLength, 0);
  assert.equal(s.info().pong.dataPort, s.info().dataPort);
  await until(() => f.commands.length);
  assert.deepEqual(
    f.commands.map((c) => c.tag),
    ["MN"],
  );
  const raw = firmwarePacket("PI", ["1", "2", "3"], 65535);
  await f.sendData(raw);
  const d = await s.read();
  assert.equal(text(d.bytes), raw);
  assert.equal(d.peer.address, f.address);
  assert.equal(d.peer.port, s.info().dataPort);
  const report = await s.close();
  assert.equal(report.forced, false);
  assert.equal(report.disconnectSent, true);
  assert.equal(report.nativeAcquisitionStopped, false);
  assert.equal(report.recordingMayContinue, true);
  assert.equal(report.recordingRequested, false);
});
test("native PO arriving before TCP still requires both pieces of ownership evidence", async (t) => {
  const f = await fixture(t, { pongBeforeTcp: true }),
    s = await opened(t, f);
  assert.equal(s.info().phase, "ready");
});
for (const [name, fw, extra, error] of [
  ["busy device", { busy: true }, {}, "busy"],
  ["wrong device ID", {}, { device: { deviceId: "not-DEV-1" } }, "ownership"],
  ["wrong pong data port", { wrongPong: true }, {}, "ownership"],
  ["missing TCP", { noTcp: true }, { timeoutMs: 100 }, "deadline"],
  ["missing PONG", { noPong: true }, { timeoutMs: 100 }, "deadline"],
])
  test(`${name} cannot become ready or receive startup power/recording controls`, async (t) => {
    const f = await fixture(t, fw),
      o = options(f, {
        ...extra,
        device: { ...options(f).device, ...extra.device },
      }),
      s = openEmotiBitWifi(o);
    t.after(() => s.close());
    await assert.rejects(s.ready, code(error));
    assert.ok(
      !f.commands.some((c) => ["MN", "RB", "RE", "ED"].includes(c.tag)),
    );
    assert.equal(s.closed, true);
    assert.equal((await s.close()).forced, false);
  });
test("lost UDP hello/connect requests retry finitely and stop after readiness", async (t) => {
  const f = await fixture(t, { dropHello: 1, dropConnect: 1 }),
    s = await opened(t, f);
  assert.equal(s.stats().connectAttempts, 2);
  assert.equal(f.advertisements.filter((x) => x.tag === "HE").length, 2);
  const attempts = s.stats().connectAttempts;
  await wait(80);
  assert.equal(s.stats().connectAttempts, attempts);
  assert.ok(s.stats().pings >= 1);
});
test("startup unchanged does not change power or begin recording", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f, { startupMode: "unchanged" });
  await wait(10);
  assert.equal(f.commands.length, 0);
  assert.equal(s.closed, false);
});
test("explicit power/recording commands retain exact outgoing bytes and never invent device/SD acknowledgments", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f),
    before = f.commands.length;
  await assert.rejects(s.startRecording("../bad"), code("input"));
  assert.equal(f.commands.length, before);
  const r = await s.startRecording("trial-17");
  assert.equal(r.data.acknowledged, false);
  assert.equal(decodeEmotiBitPacket(r.raw).payload, "trial-17");
  await s.stopRecording();
  await s.setPower("low");
  await until(() => f.commands.some((c) => c.tag === "ML"));
  assert.deepEqual(
    f.commands.map((c) => c.tag),
    ["MN", "RB", "RE", "ML"],
  );
  const report = await s.close();
  assert.equal(report.recordingMayContinue, true);
  assert.equal(report.recordingRequested, true);
});
test("wireless-off writes its explicit native command then releases locally without an extra ED", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f),
    r = await s.setPower("wireless-off");
  assert.equal(r.data.tag, "MO");
  assert.equal(s.closed, true);
  await until(() => f.commands.some((c) => c.tag === "MO"));
  assert.ok(!f.commands.some((c) => c.tag === "ED"));
});
test("heartbeat remains active without a data reader and stops on close", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f);
  await wait(90);
  assert.ok(s.stats().pings >= 2);
  assert.equal(s.closed, false);
  await s.close();
  const sent = f.advertisements.length;
  await wait(70);
  assert.equal(f.advertisements.length, sent);
});
test("missing keepalive PONG closes promptly without reconnect or recording changes", async (t) => {
  const f = await fixture(t, { stopPongs: true }),
    s = await opened(t, f, { heartbeatTimeoutMs: 90 });
  await until(() => s.closed);
  await assert.rejects(s.read(), code("deadline"));
  assert.ok(!f.commands.some((c) => c.tag === "ED"));
});
test("RD gets a correlated ACK by default without invented host timestamps or changed source datagrams", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f),
    raw = firmwarePacket("RD", ["TL", "TU"], 42);
  await f.sendData(raw);
  assert.equal(text((await s.read()).bytes), raw);
  await until(() => f.dataReplies.length);
  assert.equal(f.dataReplies.length, 1);
  const ack = decodeEmotiBitPacket(bytes(f.dataReplies[0].raw));
  assert.equal(ack.header.typeTag, "AK");
  assert.deepEqual(ack.tokens, ["42", "RD"]);
  assert.equal(s.stats().timeRequests, 1);
});
test("explicit bounded time source emits only requested native strings followed by correlated ACK;duplicates coalesce", async (t) => {
  const f = await fixture(t),
    seen = [],
    s = await opened(t, f, {
      timeSource: async (q) => {
        seen.push(q);
        q.packet.header.packetNumber = 999;
        await wait(5);
        return {
          TL: "2026-10-25_10-11-12-123000",
          TU: "2026-10-25_17-11-12-123000",
        };
      },
    }),
    raw = firmwarePacket("RD", ["TL", "TU"], 9);
  await f.sendData(raw + raw);
  assert.equal(text((await s.read()).bytes), raw + raw);
  await until(() => f.dataReplies.length === 3);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].signal.aborted, false);
  assert.deepEqual(
    f.dataReplies.map((x) => decodeEmotiBitPacket(bytes(x.raw)).header.typeTag),
    ["TL", "TU", "AK"],
  );
  assert.equal(
    decodeEmotiBitPacket(bytes(f.dataReplies[2].raw)).tokens[0],
    "9",
  );
  assert.equal(s.stats().coalescedTimeRequests, 1);
});
test("completed duplicate time-request entries expire instead of suppressing a later native request indefinitely", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f),
    raw = firmwarePacket("RD", ["TL"], 73);
  await f.sendData(raw);
  await until(() => f.dataReplies.length === 1);
  await wait(1050);
  await f.sendData(raw);
  await until(() => f.dataReplies.length === 2);
  assert.equal(s.stats().timeRequests, 2);
  assert.equal(s.stats().coalescedTimeRequests, 0);
});
test("late/hung time source cannot keep writing after cancellation and quarantines unsettled ownership", async (t) => {
  const f = await fixture(t);
  let resume;
  const s = await opened(t, f, {
    timeSource: () => new Promise((r) => (resume = r)),
    timeReplyTimeoutMs: 10,
    closeTimeoutMs: 10,
  });
  await f.sendData(firmwarePacket("RD", ["TL"], 55));
  await until(() => s.closed);
  assert.equal((await s.close()).forced, true);
  resume({ TL: "2026-10-25_10-11-12-000000" });
  await wait(10);
  assert.equal(f.dataReplies.length, 0);
  assert.throws(() => openEmotiBitWifi(options(f)), code("ownership"));
});
test("native device TCP logs are bounded,incrementally framed and consumed separately from UDP", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f),
    raw = firmwarePacket("DB", ["diagnostic"]);
  await f.sendControl(raw.slice(0, 5));
  assert.equal(s.readControl(), undefined);
  await f.sendControl(raw.slice(5));
  await until(() => s.stats().controlMessages === 1);
  assert.equal(text(s.readControl().raw), raw);
  assert.equal(s.stats().controlMessages, 0);
});
test("queue capacity fails visibly instead of silently replacing native samples or logs", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f, { maxBufferedDatagrams: 1 });
  await f.sendData(firmwarePacket("PI", ["1"]));
  await f.sendData(firmwarePacket("PI", ["2"]));
  await until(() => s.closed);
  await assert.rejects(s.read(), code("capacity"));
});
test("active readers are exclusive;abort releases all three channels and reports bounded cleanup", async (t) => {
  const f = await fixture(t),
    a = new AbortController(),
    s = await opened(t, f, { signal: a.signal }),
    r = s.read();
  await assert.rejects(s.read(), code("busy"));
  a.abort();
  await assert.rejects(r, code("aborted"));
  assert.equal((await s.close()).forced, false);
});
test("second owner cannot send packets or steal the selected device", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f),
    count = f.advertisements.length;
  assert.throws(() => openEmotiBitWifi(options(f)), code("ownership"));
  assert.equal(f.advertisements.length, count);
  assert.equal(s.closed, false);
});
test("malformed selected data and unrelated sender packets have distinct outcomes", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f),
    other = createSocket("udp4");
  t.after(() => new Promise((r) => other.close(r)));
  await new Promise((r) => other.bind(0, "127.0.0.3", r));
  await new Promise((resolve, reject) =>
    other.send("garbage", s.info().dataPort, "127.0.0.1", (e) =>
      e ? reject(e) : resolve(),
    ),
  );
  await wait(5);
  assert.equal(s.stats().rejectedPeers, 1);
  assert.equal(s.closed, false);
  await f.sendData("not-native\n");
  await until(() => s.closed);
  await assert.rejects(s.read(), code("format"));
});
test("common direct factory retains canonical typed getters,explicit RPC controls,native .api and live close report", async (t) => {
  const f = await fixture(t),
    d = emotiBitWifiDevice(["ppg", "events"], {
      source: {
        targetUserId: "u",
        connectionId: "c",
        deviceId: "e",
        transport: "wifi",
      },
      wifi: options(f),
    }),
    e = createHealthApi({ e: d }).device("e");
  await e.start({});
  await f.sendData(firmwarePacket("PI", ["10", "20"]));
  const p = await e.getPpg();
  assert.equal(p.status, "ok");
  assert.deepEqual([...p.data.ppg[0].samples], [10, 20]);
  const reply = await e.command("setPower", { mode: "low" });
  assert.equal(reply.status, "ok");
  assert.equal(reply.data.data.acknowledged, false);
  assert.equal(e.api.wifi().info().hello.deviceId, f.deviceId);
  await e.disconnect();
  assert.equal(e.api.lastCloseResult.forced, false);
  assert.equal(e.api.lastCloseResult.nativeAcquisitionStopped, false);
  assert.equal((await e.api.wifi().close()).disconnectSent, true);
});
test("invalid selectors/controls fail without side effects;IPv6 and wildcard/broadcast are outside this source profile", () => {
  for (const o of [
    {
      localAddress: "0.0.0.0",
      device: { address: "127.0.0.2", deviceId: "D" },
    },
    {
      localAddress: "127.0.0.1",
      device: { address: "255.255.255.255", deviceId: "D" },
    },
    { localAddress: "::1", device: { address: "::2", deviceId: "D" } },
  ])
    assert.throws(() => openEmotiBitWifi(o), code("input"));
});
test("immediate close before native bind is bounded and prevents any later advertising", async (t) => {
  const f = await fixture(t),
    s = openEmotiBitWifi(options(f));
  const closed = s.close();
  await assert.rejects(s.ready, code("closed"));
  const r = await closed;
  await wait(10);
  assert.equal(f.advertisements.length, 0);
  assert.equal(r.forced, false);
});
test("CPU-stalled host time callbacks cannot write late clock replies before the event-loop timer gets a turn", async (t) => {
  const f = await fixture(t),
    s = await opened(t, f, {
      timeReplyTimeoutMs: 5,
      timeSource: () => {
        const until = performance.now() + 15;
        while (performance.now() < until) {}
        return { TL: "2026-10-25_10-11-12-000000" };
      },
    });
  await f.sendData(firmwarePacket("RD", ["TL"], 7));
  await until(() => s.closed);
  assert.equal(f.dataReplies.length, 0);
  await assert.rejects(s.read(), code("deadline"));
});
