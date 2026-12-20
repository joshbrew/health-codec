import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyBrainAccess() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./brainaccess-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["board"],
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
    board = await client.start("board", {
      uid: "other",
      outputMode: "test_signal",
      source: { targetUserId: "other" },
    });
    const eeg = await board.getEeg();
    assert.equal(eeg.status, "ok");
    assert(eeg.data.eeg.channels[0].contact instanceof Float32Array);
    assert.deepEqual([...eeg.data.eeg.channels[0].contact], [1, 1, 0]);
    assert.equal(eeg.data.eeg.outputMode, "normal");
    assert.equal(eeg.raw.batch.channels.length, 10);
    assert.equal(eeg.raw.batch.source.targetUserId, "fixture-owner");
    assert.equal(eeg.raw.brainaccess.gapFill, "not-advertised");
    assert(
      eeg.raw.brainaccess.descriptor.metadata.xml.includes(
        "<output_mode>normal</output_mode>",
      ),
    );
    const accel = await board.getAccelerometer(),
      gyro = await board.getGyroscope();
    assert.equal(accel.status, "ok");
    assert.equal(accel.data.accelerometer.unit, "m/s^2");
    assert.equal(gyro.status, "ok");
    assert.equal(gyro.data.gyroscope.unit, "deg/s");
    assert.deepEqual(
      [...gyro.data.gyroscope.timestamps],
      [12.5, 12.499, 12.499],
    );
    await board.disconnect();
    return {
      workerHttp: true,
      nativeContactFloat32: true,
      fullMetadataAndRows: true,
      explicitNormalMode: true,
      sourceClocks: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
