import test from "node:test";
import { verifyNeonWebSocket } from "./neon-websocket-proof.mjs";
test(
  "actual binary WebSocket RTP/RTCP survives acquisition worker and authenticated HTTP without a backend",
  { timeout: 10000 },
  verifyNeonWebSocket,
);
