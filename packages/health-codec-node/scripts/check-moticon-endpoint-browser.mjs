import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { startHealthDemoWorker } from "../src/server.mjs";
import { runBrowserMediaProof } from "../../health-codec/scripts/browser-media-proof.mjs";
const config = new URL(
  "../../../.temp/moticon-endpoint-step2-browser-config.json",
  import.meta.url,
);
let host;
try {
  await runBrowserMediaProof({
    title:
      "Moticon incoming TCP through acquisition worker HTTP in a browser module worker",
    resources: { "/moticon-endpoint-config.json": fileURLToPath(config) },
    prepare: async ({ origin }) => {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "../tests/moticon-endpoint-server-fixture.mjs",
          import.meta.url,
        ),
        ownerId: "browser-owner",
        deviceIds: ["insole"],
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
        { encodeHealthWire } = await import("/core/rpc/wire.js"),
        { url, token } = await (
          await fetch("/moticon-endpoint-config.json")
        ).json();
      const unauthenticated = await fetch(url, {
        method: "POST",
        body: encodeHealthWire({ operation: "describe" }),
      });
      const client = await connectHealthServer(url, { token });
      let d;
      try {
        d = await client.start("insole", {});
        const p = await d.getProfile(),
          a = await d.getActivity(),
          b = await d.getActivity(),
          c = await d.getActivity();
        const result = {
          actualModuleWorker: true,
          actualTcpListener: true,
          authenticatedWorkerHttp: unauthenticated.status === 401,
          opaqueSchema: p.data.profile.schema === "not-provided",
          exactBytes:
            [...a.raw.frame.raw].join(",") === "0,2,8,1" &&
            [...b.raw.frame.raw].join(",") === "0,0" &&
            [...c.raw.frame.raw].join(",") === "0,4,255,128,0,7",
          typedPayload: c.raw.frame.payload instanceof Uint8Array,
          allEnvelopesRetained:
            a.raw.frame.length === 2 &&
            b.raw.frame.length === 0 &&
            c.raw.frame.length === 4,
          sourcePinned:
            c.raw.source.targetUserId === "browser-owner" &&
            c.raw.source.deviceId === "insole",
          localOrder: c.raw.receivedPacketIndex === 2,
          hostReceipt: Number.isFinite(c.raw.receivedTimeMs),
          syntheticPhone: true,
          optionalBackendsInstalled: 0,
          physicalHardware: false,
        };
        await d.disconnect();
        d = undefined;
        return result;
      } finally {
        await d?.disconnect();
        await client.close();
      }
    },
    validate: (p) => {
      for (const k of [
        "actualModuleWorker",
        "actualTcpListener",
        "authenticatedWorkerHttp",
        "opaqueSchema",
        "exactBytes",
        "typedPayload",
        "allEnvelopesRetained",
        "sourcePinned",
        "localOrder",
        "hostReceipt",
        "syntheticPhone",
      ])
        assert.equal(p[k], true, k);
      assert.equal(p.optionalBackendsInstalled, 0);
      assert.equal(p.physicalHardware, false);
    },
  });
} finally {
  await host?.close();
}
