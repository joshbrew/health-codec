import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeIntellivueAssociationControl } from "health-codec/clinical/intellivue";
import { startSyntheticIntellivue } from "./intellivue-peer.mjs";

export async function proveIntellivueFinalHttp() {
  const peer = await startSyntheticIntellivue({
    onRelease: async (_b, r, send) => {
      await delay(3100);
      await send(encodeIntellivueAssociationControl("release-response"), r);
    },
  });
  let host;
  try {
    const moduleUrl = new URL(
      "./intellivue-active-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("port", String(peer.port));
    moduleUrl.searchParams.set("closeMs", "5000");
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "owner",
      deviceIds: ["monitor"],
      allowedOrigins: [],
      sockets: false,
      cleanupTimeoutMs: 7000,
    });
    const client = await connectHealthServer(host.url, { token: host.token });
    await client.start("monitor", {});
    assert.deepEqual(await host.close(), { forced: false });
    assert.equal(peer.stats().releases, 1);
    assert.equal(peer.stats().errors, 0);
  } finally {
    await host?.close();
    await peer.close();
  }
  const moduleUrl = new URL(
    "./server-cleanup-fixture.mjs?forced=true",
    import.meta.url,
  );
  const forcedHost = await startHealthDemoWorker({
    moduleUrl,
    ownerId: "owner",
    deviceIds: ["sensor"],
    sockets: false,
    cleanupTimeoutMs: 1000,
  });
  try {
    const client = await connectHealthServer(forcedHost.url, {
      token: forcedHost.token,
    });
    await client.start("sensor", {});
    assert.deepEqual(await forcedHost.close(), { forced: true });
  } finally {
    await forcedHost.close();
  }
  return {
    delayedRelease3100ms: true,
    hostCleanupBudget7000ms: true,
    confirmedRelease: true,
    forcedCleanupPropagated: true,
    physicalHardware: false,
  };
}
