import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { startHealthDemoWorker } from "../src/server.mjs";
import { runBrowserMediaProof } from "../../health-codec/scripts/browser-media-proof.mjs";
const config = new URL(
  "../../../.temp/ge-bedside-reference/browser-http-config.json",
  import.meta.url,
);
let host;
try {
  await runBrowserMediaProof({
    title:
      "Datex native physiology and waveform records through acquisition-worker HTTP into a browser module worker",
    resources: { "/datex-config.json": fileURLToPath(config) },
    prepare: async ({ origin }) => {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "../tests/datex-server-fixture.mjs",
          import.meta.url,
        ),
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
        { url, token } = await (await fetch("/datex-config.json")).json(),
        client = await connectHealthServer(url, { token });
      try {
        const d = await client.start("monitor", {
          source: { targetUserId: "untrusted" },
        });
        await d.getProfile();
        const hr = await d.getHeartRate(),
          ppg = await d.getPpg();
        if (hr.status !== "ok" || ppg.status !== "ok")
          throw Error("Missing native data");
        if (
          hr.data.heartRate.records[0].value.group !==
          hr.raw.frame.record.subrecords[0].data.ecg
        )
          throw Error("Native reference lost");
        if (
          hr.raw.receivedPacketIndex !== 0 ||
          ppg.raw.receivedPacketIndex !== 1 ||
          hr.raw.source.targetUserId !== "browser-owner"
        )
          throw Error("Wrong ownership/order");
        await d.disconnect();
        return {
          nativeValue: hr.data.heartRate.records[0].value.values.hr,
          raw: hr.raw.frame.record.raw,
          samples: ppg.data.ppg.records[0].value.samples,
          sourceClock: hr.raw.frame.record.subrecords[0].timeSeconds,
        };
      } finally {
        await client.close();
      }
    },
    validate: (r) => {
      assert.equal(r.nativeValue, 72);
      assert.ok(r.raw instanceof Uint8Array);
      assert.ok(r.samples instanceof Int16Array);
      assert.equal(r.sourceClock, 0x87654321);
      for (const k of ["nativeValue", "raw", "samples", "sourceClock"])
        delete r[k];
      Object.assign(r, {
        actualModuleWorker: true,
        acquisitionWorkerHttp: true,
        hostPinnedSource: true,
        nativePhysiology: true,
        typedWaveforms: true,
        nativeReferenceGraph: true,
        oneCursor: true,
        physicalHardware: false,
        optionalBackendsInstalled: 0,
      });
    },
  });
} finally {
  await host?.close();
}
