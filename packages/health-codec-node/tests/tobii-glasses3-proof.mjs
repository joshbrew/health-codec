import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyGlasses3() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./tobii-glasses3-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["glasses"],
    allowedOrigins: [],
    sockets: false,
  });
  let client, board;
  try {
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
    board = await client.start("glasses", {
      serial: "other",
      source: { targetUserId: "other" },
      url: "ws://other/websocket",
    });
    const gaze = await board.getGaze();
    assert.equal(gaze.status, "ok");
    assert.equal(gaze.raw.source.targetUserId, "fixture-owner");
    assert.deepEqual(gaze.data.gaze.gaze2d, [0.25, 0.75]);
    assert.equal(gaze.raw.metadata.serial, "G3-SYNTHETIC-ONLY");
    assert.equal(gaze.raw.native.body[1].extension.native, true);
    const pupil = await board.getPupil();
    assert.equal(pupil.status, "ok");
    assert.equal(pupil.data.pupil.right, null);
    const motion = await board.getMagnetometer();
    assert.equal(motion.status, "ok");
    assert.deepEqual(motion.data.magnetometer.values, [7, 8, 9]);
    assert.equal(motion.raw.timestamp, 12.499);
    const event = await board.getEvents();
    assert.equal(event.status, "ok");
    assert.equal(event.data.events.data.events[0].code.value, "trial-🙂");
    assert.equal(event.data.events.done, false);
    await board.disconnect();
    return {
      workerHttp: true,
      fullNativeSignals: true,
      typedEyesAndMotion: true,
      canonicalEvents: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
