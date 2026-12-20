import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { createServer as createTlsServer } from "node:tls";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { connectPcd, adoptPcdSocket, pcdConnection } from "../src/ihe-pcd.mjs";
import { connectHl7V2 } from "../src/hl7-v2.mjs";
import { encodeMllp } from "health-codec/clinical/hl7-v2";
import {
  pcdWaveformClock,
  selectPcdMetrics,
} from "health-codec/clinical/ihe-pcd";
import {
  waveform,
  packet,
  msh,
  obr,
  obx,
} from "../../health-codec/tests/fixtures/pcd.mjs";
export async function servePcd(t, handler, tls) {
  const sockets = new Set(),
    server = tls ? createTlsServer(tls, handler) : createServer(handler);
  server.on("connection", (s) => {
    sockets.add(s);
    s.on("error", () => {});
    s.once("close", () => sockets.delete(s));
  });
  server.on("tlsClientError", () => {});
  await new Promise((r, j) => {
    server.once("error", j);
    server.listen(0, "127.0.0.1", r);
  });
  t.after(async () => {
    for (const s of sockets) s.destroy();
    await new Promise((r) => server.close(r));
  });
  return { port: server.address().port, server };
}
const endpoint = (port) => ({ security: "plain", host: "127.0.0.1", port });
test(
  "real fragmented/coalesced MLLP PCD frames preserve waveform and native message ownership;no implicit ACK",
  { timeout: 10000 },
  async (t) => {
    let incoming = 0;
    const bytes = waveform(),
      frame = encodeMllp(bytes),
      p = await servePcd(t, async (s) => {
        s.on("data", (c) => (incoming += c.length));
        s.write(frame.subarray(0, 17));
        await delay(5);
        s.end(Buffer.concat([frame.subarray(17), frame]));
      }),
      c = await connectPcd({ endpoint: endpoint(p.port) });
    t.after(() => c.close());
    const a = await c.read(),
      b = await c.read();
    assert.deepEqual(a.message.raw, bytes);
    assert.equal(a.waveforms[0].timing.option, 2);
    assert.equal(pcdWaveformClock(a, a.waveforms[0]).status, "resolved");
    assert.equal(b.observations.length, a.observations.length);
    assert.equal(await c.read(), null);
    assert.equal(incoming, 0);
    assert.equal(c.closed, true);
  },
);
test(
  "already-owned HL7 cursor is claimed once and decoder budgets are enforced",
  { timeout: 10000 },
  async (t) => {
    const p = await servePcd(t, (s) => s.end(encodeMllp(waveform()))),
      raw = await connectHl7V2({ endpoint: endpoint(p.port) }),
      c = pcdConnection(raw, { maxSamples: 1 });
    t.after(() => c.close());
    assert.equal(c.api.transport, raw);
    assert.throws(
      () => pcdConnection(raw),
      (e) => e.code === "input",
    );
    await assert.rejects(c.read(), (e) => e.code === "capacity");
    assert.equal(c.closed, true);
  },
);
test(
  "active PCD read rejects busy and abort closes the owned socket",
  { timeout: 10000 },
  async (t) => {
    const p = await servePcd(t, () => {}),
      c = await connectPcd({ endpoint: endpoint(p.port) });
    t.after(() => c.close());
    const signal = new AbortController(),
      pending = c.read(signal.signal);
    await assert.rejects(c.read(), (e) => e.code === "busy");
    signal.abort();
    await assert.rejects(pending, (e) => e.code === "aborted");
    assert.equal(c.closed, true);
    await c.close();
  },
);
test(
  "host-authorized accepted socket retains its concrete transport and read-only decode",
  { timeout: 10000 },
  async (t) => {
    let accepted;
    const ready = new Promise((r) => (accepted = r)),
      p = await servePcd(t, (s) =>
        accepted(adoptPcdSocket(s, { security: "plain" })),
      );
    const sender = await import("node:net");
    const socket = sender.connect({ host: "127.0.0.1", port: p.port });
    socket.on("error", () => {});
    t.after(() => socket.destroy());
    await new Promise((r) => socket.once("connect", r));
    const c = await ready;
    t.after(() => c.close());
    socket.write(encodeMllp(waveform()));
    const r = await c.read();
    assert.equal(r.profileStatus, "declared");
    assert.ok(c.api.transport.api.socket);
  },
);
test("codec configuration fails before making a connection", async () => {
  await assert.rejects(
    connectPcd({ endpoint: endpoint(1), codec: { maxSamples: 0 } }),
    (e) => e.code === "input",
  );
  await assert.rejects(
    connectPcd({ endpoint: endpoint(1), codec: { waveforms: "unknown" } }),
    (e) => e.code === "input",
  );
});
const tlsPaths = process.env.HEALTH_CODEC_TEST_PCD_TLS
  ? JSON.parse(process.env.HEALTH_CODEC_TEST_PCD_TLS)
  : undefined;
test(
  "real mutual TLS PCD feed verifies CA/hostname and emits typed waveform reports",
  { skip: !tlsPaths, timeout: 10000 },
  async (t) => {
    const cert = await readFile(tlsPaths.certFile),
      key = await readFile(tlsPaths.keyFile),
      ca = await readFile(tlsPaths.caFile),
      p = await servePcd(t, (s) => s.end(encodeMllp(waveform())), {
        cert,
        key,
        ca,
        requestCert: true,
        rejectUnauthorized: true,
      }),
      c = await connectPcd({
        endpoint: {
          security: "tls",
          host: "127.0.0.1",
          port: p.port,
          servername: "localhost",
          cert,
          key,
          ca,
        },
      });
    t.after(() => c.close());
    const r = await c.read();
    assert.equal(r.waveforms.length, 1);
    assert.equal(c.api.transport.api.socket.authorized, true);
  },
);
test(
  "PCD2.6 host-approved ACK traverses the explicit native transport;parse/read alone does not accept the message",
  { timeout: 10000 },
  async (t) => {
    const { createMllpDecoder, parseHl7V2, buildHl7Ack, matchHl7Ack } =
      await import("health-codec/clinical/hl7-v2");
    let complete;
    const acked = new Promise((r) => (complete = r)),
      p = await servePcd(t, (s) => {
        const frames = createMllpDecoder();
        s.on("data", (chunk) => {
          for (const frame of frames.push(chunk).frames)
            complete(parseHl7V2(frame.payload));
        });
        s.write(encodeMllp(waveform()));
      }),
      c = await connectPcd({ endpoint: endpoint(p.port) });
    t.after(() => c.close());
    const report = await c.read(),
      ack = buildHl7Ack(report.message, {
        decision: { code: "AA", responsibility: "application-accepted" },
        controlId: "accepted-test",
        timestamp: "20261024120001+0000",
      });
    await c.api.transport.send(ack.raw);
    const received = await acked;
    assert.equal(matchHl7Ack(report.message, received).successful, true);
  },
);
test(
  "complete reports precede a subsequent framing failure without resynchronization",
  { timeout: 10000 },
  async (t) => {
    const p = await servePcd(t, (s) =>
        s.end(
          Buffer.concat([
            encodeMllp(waveform()),
            Buffer.from([11, 65, 28, 88]),
          ]),
        ),
      ),
      c = await connectPcd({ endpoint: endpoint(p.port) });
    t.after(() => c.close());
    assert.equal((await c.read()).waveforms.length, 1);
    await assert.rejects(c.read(), (e) =>
      ["frame", "truncated"].includes(e.code),
    );
    assert.equal(c.closed, true);
  },
);
test(
  "active read deadline closes the PCD transport without retry",
  { timeout: 10000 },
  async (t) => {
    const p = await servePcd(t, () => {}),
      c = await connectPcd({ endpoint: endpoint(p.port), readTimeoutMs: 15 });
    t.after(() => c.close());
    await assert.rejects(c.read(), (e) => e.code === "deadline");
    assert.equal(c.closed, true);
  },
);
