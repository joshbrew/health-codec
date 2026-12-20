import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { startHealthDemoWorker } from "../src/server.mjs";
import { startSyntheticIntellivue } from "../tests/intellivue-peer.mjs";
import { runBrowserMediaProof } from "../../health-codec/scripts/browser-media-proof.mjs";
const config = new URL(
  "../../../.temp/intellivue-reference/active-browser-config.json",
  import.meta.url,
);
let host, peer;
try {
  await runBrowserMediaProof({
    title:
      "Actual UDP IntelliVue session through worker HTTP and browser module worker",
    resources: { "/intellivue-active-config.json": fileURLToPath(config) },
    prepare: async ({ origin }) => {
      peer = await startSyntheticIntellivue();
      const moduleUrl = new URL(
        "../tests/intellivue-active-server-fixture.mjs",
        import.meta.url,
      );
      moduleUrl.searchParams.set("port", String(peer.port));
      host = await startHealthDemoWorker({
        moduleUrl,
        ownerId: "browser-owner",
        deviceIds: ["monitor"],
        allowedOrigins: [origin],
        sockets: false,
      });
      await writeFile(
        config,
        JSON.stringify({ url: host.url, token: host.token }),
      );
    },
    proof: async () => {
      const { connectHealthServer } = await import("/core/api/remote.js"),
        { url, token } = await (
          await fetch("/intellivue-active-config.json")
        ).json();
      const client = await connectHealthServer(url, { token });
      let d;
      try {
        d = await client.start("monitor", {
          peer: { port: 1 },
          source: { targetUserId: "changed" },
        });
        const p = await d.getProfile(),
          r = await d.getHeartRate();
        await d.disconnect();
        return {
          actualModuleWorker: true,
          acquisitionWorkerHttp: true,
          activeUdp: true,
          hostPinnedSource: r.raw.source.targetUserId === "browser-owner",
          negotiatedProfile:
            p.data.profile.mode === "active-read-only" &&
            p.data.profile.initialDatagramIndex === 2,
          nativeNumeric: r.data.heartRate.records[0].value.value.value === 32,
          rawTypedBytes: r.raw.frame.raw instanceof Uint8Array,
          wireOrder: r.raw.receivedDatagramIndex === 2,
          physicalHardware: false,
          optionalBackendsInstalled: 0,
        };
      } finally {
        await d?.disconnect();
        await client.close();
      }
    },
    validate: (p) => {
      for (const key of [
        "actualModuleWorker",
        "acquisitionWorkerHttp",
        "activeUdp",
        "hostPinnedSource",
        "negotiatedProfile",
        "nativeNumeric",
        "rawTypedBytes",
        "wireOrder",
      ])
        assert.equal(p[key], true, key);
      assert.equal(p.physicalHardware, false);
      assert.equal(p.optionalBackendsInstalled, 0);
      assert.equal(peer.stats().releases, 1);
      assert.equal(peer.stats().errors, 0);
      assert.equal(new Set(peer.records.map((r) => r.peer.port)).size, 1);
    },
  });
} finally {
  await host?.close();
  await peer?.close();
}
