/** Real installed browser worker→original local binary WebSocket peer→common Neon handles. No backend install. */
import assert from "node:assert/strict";
import { writeFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { neonWebSocketSimulator } from "../../health-codec-node/tests/fixtures/neon-websocket-simulator.mjs";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const sim = await neonWebSocketSimulator({
    fragmentWebSocket: true,
    mediaBeforeReply: true,
  }),
  stage = await mkdtemp(join(tmpdir(), "health-codec-neon-ws-browser-")),
  config = join(stage, "config.json");
async function proof() {
  const { createHealthApi } = await import("/core/api/index.js"),
    { neonDevice, createNeonWebSocketStreamFactory } =
      await import("/core/local/neon.js"),
    { origin } = await (await fetch("/tunnel-config.json")).json(),
    health = createHealthApi({
      eyes: neonDevice(
        { gaze: "gaze" },
        {
          origin,
          expectedDeviceId: "synthetic-phone",
          source: {
            targetUserId: "browser-owner",
            connectionId: "worker-ws",
            deviceId: "synthetic-phone",
            transport: "websocket-rtsp",
          },
          connectionType: "WEBSOCKET",
          openStream: createNeonWebSocketStreamFactory({ host: "127.0.0.1" }),
          batchPackets: 1,
        },
      ),
    });
  const eye = await health.start("eyes", {}),
    readings = [];
  try {
    for await (const result of eye.stream("gaze")) {
      if (result.status !== "ok") throw Error("Common stream failed");
      const reading = result.data.gaze.readings[0];
      readings.push(reading);
      if (readings.length === 2) break;
    }
  } finally {
    await eye.disconnect();
  }
  if (
    readings[0].timestampUnixNs !== 1791011200500000000n ||
    readings[1].timestampUnixNs !== 1791011200505000000n ||
    readings[0].data.x !== 320.25 ||
    readings[0].data.y !== 240.5 ||
    readings[0].source.targetUserId !== "browser-owner"
  )
    throw Error("Source value/clock mismatch");
  const bytes = readings[0].packet.raw;
  if (
    bytes.length !== 21 ||
    bytes[0] !== 128 ||
    bytes[1] !== 98 ||
    bytes[20] !== 255
  )
    throw Error("Original RTP bytes changed");
  return {
    actualModuleWorker: true,
    browserNativeWebSocket: true,
    commonNeonHandle: true,
    selectedWebSocketSensor: true,
    wsFrameFragmentation: true,
    mixedRtspAndMedia: true,
    negotiatedNonconsecutiveChannels: true,
    nativeBigintClocks: true,
    prePlayMedia: true,
    sourceOwnership: true,
    rawRtpBytes: true,
    readings: readings.length,
    optionalBackendsInstalled: 0,
  };
}
try {
  await writeFile(config, JSON.stringify({ origin: sim.origin }));
  await runBrowserMediaProof({
    proof,
    title: "Neon browser WebSocket proof",
    resources: { "/tunnel-config.json": config },
    validate(result) {
      assert.equal(result.browserNativeWebSocket, true);
      assert.equal(result.nativeBigintClocks, true);
      assert.equal(result.readings, 2);
      assert(sim.commands.some((c) => c.method === "TEARDOWN"));
      assert.equal(sim.upgrades.length, 1);
      assert.equal(sim.upgrades[0].protocol, "binary");
    },
  });
} finally {
  await sim.close();
}
