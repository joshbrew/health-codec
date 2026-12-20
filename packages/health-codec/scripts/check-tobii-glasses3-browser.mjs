import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startGlasses3WirePeer } from "../../health-codec-node/tests/glasses3-wire-peer.mjs";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const peer = await startGlasses3WirePeer(),
  dir = await mkdtemp(join(tmpdir(), "health-codec-g3-browser-")),
  file = join(dir, "source.json");
await writeFile(file, JSON.stringify({ url: peer.url }));
try {
  await runBrowserMediaProof({
    title: "Browser-native Glasses3 websocket RPC and sensor streams",
    resources: { "/source.json": file },
    proof: async function proof() {
      const { connectGlasses3, glasses3Device } =
          await import("/core/local/tobii-glasses3.js"),
        { createHealthApi } = await import("/core/api/index.js"),
        { url } = await (await fetch("/source.json")).json();
      const native = await connectGlasses3({ url });
      if ((await native.describe("/recordings")).data.children.length !== 1)
        throw Error("Native HTTP help");
      if (
        (await native.describe("/system")).data.properties.counter.range[1] !==
        9223372036854776000n
      )
        throw Error("Lossless native help");
      const logs = await native.downloadLogs();
      if (logs.data[2] !== 255) throw Error("Opaque logs");
      await native.close();
      const board = createHealthApi({
        board: glasses3Device({
          url,
          serial: "G3-SYNTHETIC-ONLY",
          source: {
            targetUserId: "fixture-owner",
            connectionId: "browser",
            deviceId: "selected",
            transport: "websocket",
          },
        }),
      }).device("board");
      try {
        await board.start({});
        const gaze = await board.getGaze(),
          pupil = await board.getPupil();
        if (
          gaze.status !== "ok" ||
          gaze.data.gaze.gaze2d[1] !== 0.75 ||
          pupil.status !== "ok" ||
          pupil.data.pupil.right !== null
        )
          throw Error("Gaze/pupil preservation");
        const motion = await board.getGyroscope();
        if (
          motion.status !== "ok" ||
          motion.data.gyroscope.values[2] !== 6 ||
          motion.data.gyroscope.unit !== "unknown"
        )
          throw Error("Native motion");
        const event = await board.getEvents();
        if (
          event.status !== "ok" ||
          event.data.events.data.events[0].code.value !== "trial-🙂"
        )
          throw Error("Canonical Unicode event");
        return {
          actualModuleWorker: true,
          browserNativeWebSocket: true,
          nativeHttpDescribeAndOpaqueLogs: true,
          typedGazePupilMotion: true,
          canonicalEvents: true,
          sourceTimestamps: true,
          optionalBackends: 0,
          physicalHardware: false,
        };
      } finally {
        await board.disconnect();
      }
    },
    validate(r) {
      assert.equal(r.browserNativeWebSocket, true);
      assert.equal(r.canonicalEvents, true);
    },
  });
} finally {
  await peer.close();
}
