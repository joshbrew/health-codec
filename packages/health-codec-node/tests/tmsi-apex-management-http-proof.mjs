import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
export async function proveApexManagementHttp() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "./tmsi-apex-management-server-fixture.mjs",
      import.meta.url,
    ),
    ownerId: "fixture-owner",
    deviceIds: ["board"],
    allowedOrigins: [],
    sockets: false,
  });
  let client;
  try {
    client = await connectHealthServer(host.url, { token: host.token });
    const b = await client.start("board");
    const config = (await b.getProfile()).data.profile.configuration;
    assert.equal(
      (await b.command("setConfiguration", { ...config, BaseSampleRate: 1024 }))
        .data.requested.BaseSampleRate,
      1024,
    );
    const schedule = (await b.command("getRecordingConfiguration", {})).data;
    assert.equal(schedule.StartTime.Year, 126);
    assert.equal(schedule.UserString1[0], 111);
    const list = (await b.command("getRecordings", 1)).data;
    assert.equal(list.recordings[0].RecFileID, 65535);
    assert.equal(list.atCapacity, true);
    const file = (await b.command("inspectRecording", 65535)).data;
    assert.deepEqual(
      file.channels.map((c) => c.ChanIdx),
      [51, 52, 99],
    );
    assert.equal(file.details.NumberOfSamples, 4294967295);
    assert.equal(file.impedanceReports[1].ChanIdx, 65535);
    assert.equal((await b.command("getEvent", {})).data.scope, "driver-global");
    await assert.rejects(
      b.command("resetCard", {}),
      (e) => e.code === "forbidden",
    );
    await b.command("startRecordingDownload", {
      fileId: 65535,
      startCounter: 4294967294,
      numberOfSamples: 4,
    });
    const a = (await b.command("readRecording", {})).data;
    assert.deepEqual(a.channelIndices, [51, 52, 99]);
    assert.equal(a.dataType, 3);
    assert.equal(a.layoutProvenance, "native-file-metadata");
    assert.equal(new Uint32Array(a.samples.buffer)[3], 0x7fc12345);
    assert.equal(typeof a.receivedTimeNs, "bigint");
    await b.command("readRecording", {});
    assert.equal(
      (await b.command("getRecordingTransferStatus", {})).data
        .deliveredSampleSets,
      4,
    );
    await b.command("stopRecordingDownload", {});
    await b.disconnect();
  } finally {
    await client?.close();
    await host.close();
  }
}
