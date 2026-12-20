import { proveCn } from "./cn-proof.mjs";
import { createServer, createConnection } from "node:net";
import { once } from "node:events";
import { acceptTcpPort } from "health-codec-node/ports";
import { connectSysmexCn } from "health-codec/clinical/sysmex-cn";
import { encodeAstmFrame, astmTextBytes } from "health-codec/clinical/astm";
const proof = await proveCn(
  () => import("health-codec/clinical/sysmex-cn"),
  () => import("health-codec/api"),
  () => import("health-codec/clinical/astm"),
);
const listener = createServer({ pauseOnConnect: true });
listener.listen(0, "127.0.0.1");
await once(listener, "listening");
let peer, connection;
try {
  const opening = connectSysmexCn({
    model: "CN-6500",
    source: {
      targetUserId: "proof-owner",
      connectionId: "cn-tcp",
      deviceId: "configured-cn6500",
      transport: "tcp",
    },
    mode: "passive-tap",
    openPort: (signal) =>
      acceptTcpPort(listener, {
        peerAddress: "127.0.0.1",
        signal,
        readTimeoutMs: null,
      }),
  });
  peer = createConnection({ host: "127.0.0.1", port: listener.address().port });
  await once(peer, "connect");
  connection = await opening;
  const text =
    "H|\\^&|||CN-6500^00-30^00001||||||||E1394-97\rP|1\rO|1||000001^01^ID^B||||||||N\rR|1|^^^041^PT sec^100.00^9|  10.2|sec\rL|1|N\r";
  peer.write(
    Uint8Array.of(
      5,
      ...encodeAstmFrame(1, astmTextBytes(text), "final", 64000),
      4,
    ),
  );
  const report = await connection.read();
  if (
    report.message.model !== "CN-6500" ||
    connection.api.port().api.socket().remoteAddress !== "127.0.0.1"
  )
    throw Error("CN accepted TCP proof");
  proof.actualAcceptedTcp = true;
  proof.nativeSocketRetained = true;
} finally {
  if (connection) await connection.close();
  peer?.destroy();
  await new Promise((r) => listener.close(r));
}
console.log(JSON.stringify(proof));
