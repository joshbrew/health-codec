import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
export async function proveSagaManagementHttp() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL(
      "./tmsi-saga-management-server-fixture.mjs",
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
    const b = await client.start("board"),
      list = (await b.command("getRecordings", 1)).data;
    assert.equal(list.recordings[0].RecFileID, 65535);
    assert.equal(list.recordings[0].StartTime.Year, 126);
    const metadata = (await b.command("inspectRecording", 65535)).data;
    assert.equal(metadata.metadata.RecFileID, -1);
    assert.equal(metadata.impedanceBuffer[0].Impedance, 1.25);
    assert.equal(metadata.transferStop.nativeStatus, 0);
    const clock = {
      Seconds: 59,
      Minutes: 58,
      Hours: 23,
      DayOfMonth: 31,
      Month: 0,
      Year: 126,
      WeekDay: 6,
      YearDay: 30,
    };
    assert.deepEqual(
      (await b.command("setClock", clock)).data.requested,
      clock,
    );
    await assert.rejects(
      b.command("setConfiguration", {}),
      (e) => e.code === "forbidden",
    );
    await b.command("startRecordingDownload", {
      fileId: 65535,
      channelIndices: [0, 1, 2, 3],
      layoutProvenance: "host-declared-recording-layout",
      maxSampleSets: 4,
    });
    const chunk = (await b.command("readRecording", {})).data;
    assert.equal(chunk.dataType, 3);
    assert.equal(new Uint32Array(chunk.samples.buffer)[1], 0x7fc12345);
    assert.equal(chunk.layoutProvenance, "host-declared-recording-layout");
    assert.equal(typeof chunk.receivedTimeNs, "bigint");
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
