/** Executed only in the offline installed-tarball consumer, with outside dependency resolution blocked. */
import assert from "node:assert/strict";
import { createServer } from "node:net";
import { readFile } from "node:fs/promises";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
const sockets = new Set(),
  rec =
    '<REC CNT="1" TIME_TICK="9007199254740993" BPOGX=".25" BPOGY=".75" BPOGV="0" LPD="15" LPUPILD=".003"/>\r\n';
const server = createServer((socket) => {
  sockets.add(socket);
  socket.on("error", () => {});
  socket.on("close", () => sockets.delete(socket));
  let pending = "";
  socket.on("data", (chunk) => {
    pending += chunk.toString("utf8");
    for (;;) {
      const at = pending.indexOf("\r\n");
      if (at < 0) break;
      const line = pending.slice(0, at);
      pending = pending.slice(at + 2);
      const id = /ID="([^"]+)"/.exec(line)[1];
      socket.write(
        (id === "ENABLE_SEND_DATA" ? rec : "") +
          '<ACK ID="' +
          id +
          '" STATE="1"/>\r\n' +
          (id === "ENABLE_SEND_DATA"
            ? rec + '<CAL ID="CALIB_START_PT" PT="1" CALX=".5" CALY=".5"/>\r\n'
            : ""),
      );
    }
  });
});
await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(0, "127.0.0.1", resolve);
});
let host, client;
try {
  const moduleUrl = new URL("./gazepoint-devices.mjs", import.meta.url);
  moduleUrl.searchParams.set("port", String(server.address().port));
  host = await startHealthDemoWorker({
    moduleUrl,
    ownerId: "fixture-owner",
    deviceIds: ["eyes"],
    allowedOrigins: [],
    sockets: false,
  });
  client = await connectHealthServer(host.url, { token: host.token });
  const eyes = await client.start("eyes"),
    g = await eyes.getGaze(),
    p = await eyes.getPupil(),
    e = await eyes.getEvents();
  assert.equal(g.status, "ok");
  assert.equal(g.data.gaze.BPOGV, 0);
  assert.equal(g.raw.message.data.TIME_TICK, 9007199254740993n);
  assert.equal(new TextDecoder().decode(g.raw.message.raw), rec);
  assert.equal(p.data.pupil.LPD, 15);
  assert.equal(p.data.pupil.LPUPILD, 0.003);
  assert.equal(e.data.events[0].clock.kind, "sample");
  assert.equal(e.raw.message.data.ID, "CALIB_START_PT");
  const guide = await readFile(
    new URL("./node_modules/health-codec/docs/motion/GAZEPOINT.md", import.meta.url),
    "utf8",
  );
  assert.match(guide, /revision 2021-02-09/);
} finally {
  await client?.close();
  await host?.close();
  for (const socket of sockets) socket.destroy();
  await new Promise((r) => server.close(r));
}
