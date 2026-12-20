import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyTmsi() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./tmsi-server-fixture.mjs", import.meta.url),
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
      sourceId: "tmsi-9",
      source: { targetUserId: "other" },
    });
    const eeg = await board.getEeg();
    assert.equal(eeg.status, "ok");
    assert(eeg.data.eeg.channels[0].values instanceof Float32Array);
    assert.deepEqual([...eeg.data.eeg.channels[0].values], [1.25, -2.5, NaN]);
    assert.equal(eeg.raw.batch.channels.length, 6);
    assert.equal(eeg.raw.batch.source.targetUserId, "fixture-owner");
    assert.equal(eeg.raw.tmsi.synchronization.offsetMeanSeconds, 0.0335);
    assert.equal(eeg.raw.tmsi.acquisition, "live-or-replay-not-advertised");
    assert(
      eeg.raw.tmsi.descriptor.metadata.xml.includes("<type>COUNTER</type>"),
    );
    const emg = await board.getEmg();
    assert.equal(emg.status, "ok");
    assert.equal(emg.data.emg.metric, "emg");
    assert.deepEqual([...emg.data.emg.channels[0].values], [2, -4, Infinity]);
    assert.deepEqual([...emg.raw.batch.timestamps], [12.5, 12.499, 12.499]);
    await board.disconnect();
    return {
      workerHttp: true,
      nativeFloat32: true,
      fullMetadataAndRows: true,
      exactClocks: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
