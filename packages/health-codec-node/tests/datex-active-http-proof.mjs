import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
export async function proveDatexActiveHttp({
  forced = false,
  startupFailure = false,
} = {}) {
  let host, client;
  try {
    const moduleUrl = new URL(
      "./datex-active-server-fixture.mjs",
      import.meta.url,
    );
    if (forced) moduleUrl.searchParams.set("forced", "1");
    if (startupFailure) moduleUrl.searchParams.set("startup-failure", "1");
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "authorized-owner",
      deviceIds: ["monitor"],
      resourceKeys: { monitor: "physical-datex-port" },
      allowedOrigins: [],
      sockets: false,
    });
    client = await connectHealthServer(host.url, { token: host.token });
    if (startupFailure) {
      await assert.rejects(client.start("monitor", {}));
      await client.close().catch(() => {});
      client = undefined;
      assert.deepEqual(await host.close(), { forced: true });
      host = undefined;
      return {
        failedSetupReceiptPreserved: true,
        forcedReceiptPreserved: true,
        physicalHardware: false,
        optionalBackendsInstalled: 0,
      };
    }
    const d = await client.start("monitor", {
      source: { targetUserId: "untrusted" },
      startup: [{ intervalSeconds: 1 }],
      expectedDriLevels: [255],
    });
    const profile = await d.getProfile();
    assert.equal(profile.data.profile.mode, "active-host-reviewed-requests");
    assert.equal(profile.data.profile.readiness, "host-writes-completed");
    assert.equal(profile.data.profile.declaredWaveformSamplesPerSecond, 100);
    const hr = await d.getHeartRate(),
      ppg = await d.getPpg();
    assert.equal(hr.status, "ok");
    assert.equal(ppg.status, "ok");
    assert.equal(hr.data.heartRate.records[0].value.values.hr, 72);
    assert.equal(
      hr.data.heartRate.records[0].value.group,
      hr.raw.frame.record.subrecords[0].data.ecg,
    );
    assert.equal(hr.raw.source.targetUserId, "authorized-owner");
    assert.equal(hr.raw.receivedPacketIndex, 0);
    assert.equal(ppg.raw.receivedPacketIndex, 1);
    assert.ok(ppg.data.ppg.records[0].value.samples instanceof Int16Array);
    await assert.rejects(d.command("write", {}));
    if (forced) await assert.rejects(d.disconnect());
    else await d.disconnect();
    // A forced native receipt terminates the remote session; client close may report that termination.
    await client.close().catch((error) => {
      if (!forced) throw error;
    });
    client = undefined;
    assert.deepEqual(await host.close(), { forced });
    host = undefined;
    return {
      authenticatedWorkerHttp: true,
      hostPinnedPlanAndSource: true,
      typedNativeReferenceGraph: true,
      oneDemandCursor: true,
      readinessHostWritesOnly: true,
      ungrantedWritesRejected: true,
      forcedReceiptPreserved: forced,
      confirmedCleanup: !forced,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
    };
  } finally {
    await client?.close().catch(() => {});
    await host?.close();
  }
}
