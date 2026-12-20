import assert from "node:assert/strict";
import { createServer, createConnection } from "node:net";
import { once } from "node:events";
import { acceptTcpPort } from "health-codec-node/ports";
import {
  connectSysmexCs2500,
  sysmexCs2500Results,
} from "health-codec/clinical/sysmex-cs2500";
import { astmTextBytes, encodeAstmFrame } from "health-codec/clinical/astm";
import { proveCs2500 } from "./cs2500-proof.mjs";
const portable = await proveCs2500(
  () => import("health-codec/clinical/sysmex-cs2500"),
  () => import("health-codec/api"),
  () => import("health-codec/clinical/astm"),
);
const records = [
  "H|\\^&|||CS-2500^synthetic^00001^^^DEMO^BV981798||||||||E1394-97",
  "P|1",
  "O|1||000001^01^SYNTHETIC^B||R||||||N",
  "R|1|^^^041^SYNTHETIC^100.00^9|----.-|sec||A",
  "L|1|N",
];
const server = createServer({ pauseOnConnect: true });
server.listen(0, "127.0.0.1");
await once(server, "listening");
let peer, c;
try {
  const pending = connectSysmexCs2500({
    source: {
      targetUserId: "synthetic-owner",
      connectionId: "feed",
      deviceId: "selected-cs2500",
      transport: "tcp",
    },
    mode: "receiver",
    acceptFrame: () => true,
    openPort: (signal) =>
      acceptTcpPort(server, {
        peerAddress: "127.0.0.1",
        signal,
        timeoutMs: 2000,
        readTimeoutMs: null,
      }),
  });
  peer = createConnection({ host: "127.0.0.1", port: server.address().port });
  peer.on("error", () => {});
  await once(peer, "connect");
  c = await pending;
  peer.write(
    Uint8Array.of(
      5,
      ...records.flatMap((r, i) => [
        ...encodeAstmFrame(
          (i + 1) % 8,
          astmTextBytes(r + "\r"),
          "final",
          63993,
        ),
      ]),
      4,
    ),
  );
  const b = await c.read();
  assert.equal(sysmexCs2500Results(b.message)[0].native.value.raw, "----.-");
  assert.equal(b.rawMessage, b.message.original);
  assert.equal(c.api.port().api.socket().remoteAddress, "127.0.0.1");
  assert.equal((await c.close()).forced, false);
  console.log(
    JSON.stringify({
      ...portable,
      actualAcceptedTcp: true,
      correctIpuClientTopology: true,
      nativeSocketRetained: true,
    }),
  );
} finally {
  await c?.close();
  peer?.destroy();
  await new Promise((r) => server.close(r));
}
