import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { startSyntheticIntellivue } from "./intellivue-peer.mjs";
export async function proveIntellivueActiveHttp() {
  const peer = await startSyntheticIntellivue();
  let host, client, d;
  try {
    const moduleUrl = new URL(
      "./intellivue-active-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("port", String(peer.port));
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "udp-owner",
      deviceIds: ["monitor"],
      allowedOrigins: [],
      sockets: false,
      timeoutMs: 200000,
    });
    client = await connectHealthServer(host.url, {
      token: host.token,
      timeoutMs: 230000,
    });
    d = await client.start("monitor", {
      peer: { address: "127.0.0.1", port: 1 },
      source: { targetUserId: "changed" },
    });
    assert.equal((await d.getProfile()).data.profile.mode, "active-read-only");
    assert.equal(peer.stats().polls, 0);
    const r = await d.getHeartRate();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "udp-owner");
    assert.equal(r.raw.receivedDatagramIndex, 2);
    assert.ok(r.raw.frame.raw instanceof Uint8Array);
    assert.equal(r.data.heartRate.records[0].value.value.value, 32);
    await assert.rejects(d.command("send", {}));
    await d.disconnect();
    assert.equal(peer.stats().releases, 1);
    assert.equal(peer.stats().errors, 0);
    assert.equal(new Set(peer.records.map((r) => r.peer.port)).size, 1);
    return {
      acquisitionWorkerHttp: true,
      actualUdp: true,
      fixedSourcePort: true,
      hostPinnedPeerAndOwner: true,
      nativeTypedBytes: true,
      confirmedMds: true,
      confirmedRelease: true,
      noImplicitPollOnSetup: true,
      longOperationBudget: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  } finally {
    await d?.disconnect();
    await client?.close();
    await host?.close();
    await peer.close();
  }
}
