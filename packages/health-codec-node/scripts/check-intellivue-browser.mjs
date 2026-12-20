import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { startHealthDemoWorker } from "../src/server.mjs";
import { runBrowserMediaProof } from "../../health-codec/scripts/browser-media-proof.mjs";
const config = new URL(
  "../../../.temp/intellivue-reference/common-browser-config.json",
  import.meta.url,
);
let host;
try {
  await runBrowserMediaProof({
    title:
      "IntelliVue common getters through acquisition-worker HTTP in an actual browser worker",
    resources: { "/intellivue-config.json": fileURLToPath(config) },
    prepare: async ({ origin }) => {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "../tests/intellivue-server-fixture.mjs",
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
        { url, token } = await (await fetch("/intellivue-config.json")).json();
      const client = await connectHealthServer(url, { token });
      let d;
      try {
        d = await client.start("monitor", {});
        const p = await d.getProfile(),
          hr = await d.getHeartRate(),
          alarm = await d.getEvents();
        return {
          actualModuleWorker: true,
          acquisitionWorkerHttp: true,
          profileNoPull:
            p.data.profile.mode === "passive-authorized-packets" &&
            hr.raw.receivedDatagramIndex === 0,
          sourcePinned: hr.raw.source.targetUserId === "browser-owner",
          typedNativeValues:
            hr.data.heartRate.records[0].value.value.value === 32 &&
            hr.data.heartRate.records[0].value.raw instanceof Uint8Array,
          nativeUnits: hr.data.heartRate.records[0].value.unitCode === 2720,
          qualityPreserved: hr.data.heartRate.records[0].value.state.raw === 0,
          rawBytes:
            hr.raw.frame.raw instanceof Uint8Array &&
            hr.raw.frame.raw[0] === 225,
          oneCursor: alarm.raw.receivedDatagramIndex === 1,
          exactAlarmText:
            alarm.data.events.records[0].value.alarms[0].info.decoded.label
              .text === "** \ue40d\ud800\0",
          hostReceipt: hr.raw.receivedTimeMs === 123,
          syntheticAuthorizedFeed: true,
          liveMonitor: false,
          physicalHardware: false,
          optionalBackendsInstalled: 0,
        };
      } finally {
        await d?.disconnect();
        await client.close();
      }
    },
    validate: (p) => {
      for (const k of [
        "actualModuleWorker",
        "acquisitionWorkerHttp",
        "profileNoPull",
        "sourcePinned",
        "typedNativeValues",
        "nativeUnits",
        "qualityPreserved",
        "rawBytes",
        "oneCursor",
        "exactAlarmText",
        "hostReceipt",
        "syntheticAuthorizedFeed",
      ])
        assert.equal(p[k], true, k);
      assert.equal(p.liveMonitor, false);
      assert.equal(p.physicalHardware, false);
      assert.equal(p.optionalBackendsInstalled, 0);
    },
  });
} finally {
  await host?.close();
}
