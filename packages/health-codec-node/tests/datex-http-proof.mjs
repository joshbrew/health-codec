import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
export async function proveDatexHttp() {
  let host, client, d;
  try {
    host = await startHealthDemoWorker({
      moduleUrl: new URL("./datex-server-fixture.mjs", import.meta.url),
      ownerId: "authorized-owner",
      deviceIds: ["monitor"],
      allowedOrigins: [],
      sockets: false,
    });
    client = await connectHealthServer(host.url, { token: host.token });
    d = await client.start("monitor", {
      source: { targetUserId: "untrusted" },
      request: "start-monitor",
    });
    const profile = await d.getProfile();
    assert.equal(profile.data.profile.mode, "passive-authorized-serial");
    const hr = await d.getHeartRate();
    assert.equal(hr.status, "ok");
    const value = hr.data.heartRate.records[0];
    assert.equal(value.value.values.hr, 72);
    assert.equal(value.subrecord, hr.raw.frame.record.subrecords[0]);
    assert.equal(value.value.group, hr.raw.frame.record.subrecords[0].data.ecg);
    assert.ok(hr.raw.frame.record.raw instanceof Uint8Array);
    assert.equal(hr.raw.source.targetUserId, "authorized-owner");
    assert.equal(hr.raw.receivedPacketIndex, 0);
    assert.equal(hr.raw.frame.record.subrecords[0].timeSeconds, 0x87654321);
    assert.equal(hr.raw.frame.record.header.timeSeconds, 0xfedcba98);
    const ppg = await d.getPpg();
    assert.ok(ppg.data.ppg.records[0].value.samples instanceof Int16Array);
    assert.deepEqual(
      [...ppg.data.ppg.records[0].value.samples],
      [1, -2, 125, 126],
    );
    assert.equal(ppg.raw.receivedPacketIndex, 1);
    assert.equal((await d.getSleep()).status, "unsupported");
    await assert.rejects(d.command("send", {}));
    await d.disconnect();
    d = await client.start("monitor", {});
    assert.equal((await d.getHeartRate()).raw.receivedPacketIndex, 0);
    await d.disconnect();
    await client.close();
    client = undefined;
    assert.deepEqual(await host.close(), { forced: false });
    return {
      authenticatedWorkerHttp: true,
      hostPinnedSource: true,
      typedNativeNumeric: true,
      typedWaveforms: true,
      nativeReferenceGraph: true,
      dualNativeClocks: true,
      oneCursor: true,
      ungrantedWritesRejected: true,
      reopen: true,
      confirmedCleanup: true,
      syntheticAuthorizedFeed: true,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
    };
  } finally {
    await client?.close();
    await host?.close();
  }
}
