/** Shared by the targeted test and isolated installed-archive consumer. No vendor backend. */
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyGazepointBiometrics() {
  const sockets = new Set(),
    commands = [];
  const rec =
    '<REC HR="53" HRV="0" HRP="-32768" GSR="67296" GSRV="0" LPD="14.5" LPUPILD=".0032" LPMM="3.25" LPMMV="1" DIAL=".625" TTL0="1015" TTL1="1" TTLV="0" BKID="17" BKDUR=".125" BKPMIN="12" PIXX=".3" PIXS=".18" PIXV="1" APOGX="-.2" APOGV="0" TIME_TICK="9223372036854775807"/>\r\n';
  const update = (id) =>
    `<UPDATE ACTIVE_ID="${id}" MAX_ID="2" X="-1920" Y="0" WIDTH="1920" HEIGHT="1080"/>\r\n`;
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.on("error", () => {});
    socket.on("close", () => sockets.delete(socket));
    let pending = "";
    socket.on("data", (b) => {
      pending += b.toString("utf8");
      for (;;) {
        const at = pending.indexOf("\r\n");
        if (at < 0) break;
        const line = pending.slice(0, at);
        pending = pending.slice(at + 2);
        commands.push(line);
        const id = /ID="([^"]+)"/.exec(line)[1];
        const reply =
          id === "TRACKER_ID"
            ? '<ACK ID="TRACKER_ID" ACTIVE_ID="1" MAX_ID="2" SEARCH="NONE"/>\r\n'
            : `<ACK ID="${id}" STATE="1"/>\r\n`;
        const combined =
          id === "ENABLE_SEND_DATA"
            ? rec + reply + update(1) + rec + rec
            : reply;
        socket.write(combined.slice(0, 13));
        setImmediate(() => {
          if (!socket.destroyed) socket.write(combined.slice(13));
        });
      }
    });
  });
  let host, client;
  try {
    await new Promise((r, j) => {
      server.once("error", j);
      server.listen(0, "127.0.0.1", r);
    });
    const moduleUrl = new URL(
      "./gazepoint-biometrics-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("port", String(server.address().port));
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["body"],
      allowedOrigins: [],
      sockets: false,
    });
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "describe" }),
        })
      ).status,
      401,
    );
    client = await connectHealthServer(host.url, { token: host.token });
    const body = await client.start("body");
    const hr = await body.getHeartRate();
    assert.equal(hr.status, "ok");
    assert.deepEqual(hr.data.heartRate, { HR: 53, HRV: 0, HRP: -32768 });
    assert.equal(hr.raw.message.data.TIME_TICK, 9223372036854775807n);
    assert.equal(hr.raw.message.data.DIAL, 0.625);
    assert.equal(new TextDecoder().decode(hr.raw.message.raw), rec);
    const event = await body.getEvents();
    assert.equal(event.status, "ok");
    assert.equal(event.raw.message.tag, "UPDATE");
    assert.equal(event.data.events[0].channel, 1);
    assert.equal(event.data.events[0].clock.kind, "sample");
    const eda = await body.getEda();
    assert.deepEqual(eda.data.eda, { GSR: 67296, GSRV: 0 });
    const pupil = await body.getPupil();
    assert.equal(pupil.data.pupil.LPMM, 3.25);
    assert.equal(pupil.data.pupil.LPD, 14.5);
    assert.ok(commands.includes('<GET ID="TRACKER_ID" />'));
    assert.ok(commands.some((s) => s.includes("ENABLE_SEND_HR_PULSE")));
    assert.ok(
      !commands.some(
        (s) => s.includes("AAC_FILTER") || s.includes("MARKER_PIX"),
      ),
    );
    for (const socket of sockets) socket.write(update(2) + rec);
    const drift = await body.getHeartRate();
    assert.notEqual(drift.status, "ok");
    assert.equal(drift.data, undefined);
    return {
      authenticated: true,
      typedBiometrics: true,
      pinnedTracker: true,
      exactRawAndTicks: true,
      backendInstalled: false,
    };
  } finally {
    await client?.close();
    await host?.close();
    for (const socket of sockets) socket.destroy();
    if (server.listening) await new Promise((r) => server.close(r));
  }
}
