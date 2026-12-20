import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { startHealthDemoWorker } from "../src/server.mjs";
import { runBrowserMediaProof } from "../../health-codec/scripts/browser-media-proof.mjs";
const config = new URL(
  "../../../.temp/ge-bedside-reference/active-http-config.json",
  import.meta.url,
);
let host;
try {
  await runBrowserMediaProof({
    title:
      "Datex active session through acquisition-worker HTTP into browser worker",
    resources: { "/active-config.json": fileURLToPath(config) },
    prepare: async ({ origin }) => {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "../tests/datex-active-server-fixture.mjs",
          import.meta.url,
        ),
        ownerId: "browser-owner",
        deviceIds: ["monitor"],
        resourceKeys: { monitor: "physical-datex-port" },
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
        { url, token } = await (await fetch("/active-config.json")).json(),
        client = await connectHealthServer(url, { token });
      try {
        const d = await client.start("monitor", {
            startup: [],
            source: { targetUserId: "untrusted" },
          }),
          p = await d.getProfile(),
          hr = await d.getHeartRate(),
          ppg = await d.getPpg();
        if (
          p.data.profile.readiness !== "host-writes-completed" ||
          p.data.profile.mode !== "active-host-reviewed-requests" ||
          hr.raw.source.targetUserId !== "browser-owner" ||
          hr.raw.receivedPacketIndex !== 0 ||
          ppg.raw.receivedPacketIndex !== 1 ||
          hr.data.heartRate.records[0].value.group !==
            hr.raw.frame.record.subrecords[0].data.ecg
        )
          throw Error("host plan/ownership/native reference mismatch");
        await d.disconnect();
        return {
          raw: hr.raw.frame.record.raw,
          samples: ppg.data.ppg.records[0].value.samples,
          actualModuleWorker: true,
          acquisitionWorkerHttp: true,
          hostPinnedPlanAndSource: true,
          hostReceiptOnly: true,
          oneDemandCursor: true,
          typedNativeReferenceGraph: true,
          physicalHardware: false,
          optionalBackendsInstalled: 0,
        };
      } finally {
        await client.close();
      }
    },
    validate: (r) => {
      assert.ok(r.raw instanceof Uint8Array);
      assert.ok(r.samples instanceof Int16Array);
      assert.deepEqual([...r.samples], [1, -2, 125, 126]);
      delete r.raw;
      delete r.samples;
    },
  });
  assert.deepEqual(await host.close(), { forced: false });
  host = undefined;
} finally {
  await host?.close();
}
