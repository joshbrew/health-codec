import assert from "node:assert/strict";
import { mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startHealthDemoWorker } from "../src/server.mjs";
import { runBrowserMediaProof } from "../../health-codec/scripts/browser-media-proof.mjs";
import { bsf } from "../../health-codec/tests/fixtures/amti.mjs";
const dir = await mkdtemp(join(tmpdir(), "health-codec-amti-browser-")),
  path = join(dir, "synthetic.bsf"),
  runtime = join(dir, "runtime.json");
let host;
try {
  await writeFile(path, bsf());
  const moduleUrl = new URL(
    "../tests/amti-server-fixture.mjs",
    import.meta.url,
  );
  moduleUrl.searchParams.set("path", path);
  await runBrowserMediaProof({
    title:
      "AMTI host-fixed readonly file worker through authenticated browser HTTP",
    resources: { "/runtime.json": runtime },
    prepare: async ({ origin }) => {
      host = await startHealthDemoWorker({
        moduleUrl,
        ownerId: "authorized-owner",
        deviceIds: ["plate"],
        sockets: false,
        allowedOrigins: [origin],
      });
      await writeFile(
        runtime,
        JSON.stringify({ url: host.url, token: host.token }),
      );
    },
    proof: async () => {
      const { connectHealthServer, healthHttpTransport } =
          await import("/core/api/remote.js"),
        runtime = await (await fetch("/runtime.json")).json(),
        transport = healthHttpTransport(runtime.url, { token: runtime.token }),
        client = await connectHealthServer(transport);
      let d;
      try {
        d = await client.start("plate", {
          path: "replacement",
          source: { targetUserId: "other" },
          batchRows: 100,
        });
        const p = await d.getProfile(),
          f = await d.getForce(),
          a = await d.getActivity();
        let ungrantedCommandBlocked = false;
        try {
          await transport.request({
            operation: "command",
            deviceId: "plate",
            command: "deleteRecording",
            request: {},
          });
        } catch (e) {
          ungrantedCommandBlocked = e.code === "forbidden";
        }
        const proof = {
          actualBrowserReadonlyHttp: true,
          profileVersion: p.data.profile.version,
          source: f.raw.source.targetUserId,
          nativeUnitFlag: f.raw.header.main.units,
          declaredForceUnit: f.data.force.channels[0].unit,
          stride: f.data.force.stride,
          sharedMatrix: f.data.force.values === f.raw.values,
          sharedHeader: f.data.force.header === f.raw.header,
          nativeNaN: Number.isNaN(f.raw.values[1]),
          negativeZero: Object.is(f.raw.values[0], -0),
          infinity: f.raw.values[2] === Infinity,
          nanPayload:
            new DataView(f.raw.raw.buffer, f.raw.raw.byteOffset).getBigUint64(
              8,
              true,
            ) === 0x7ff8000000001234n,
          all32Slots: f.raw.header.instruments[0].sens.length === 32,
          finiteLastBatch: a.raw.done && a.raw.rowStart === 2,
          hostFixedBatchRows: f.raw.rows === 2,
          ungrantedCommandBlocked,
          optionalBackendsInstalled: 0,
          vendorSdkExecuted: false,
          physicalHardware: false,
        };
        await d.disconnect();
        d = undefined;
        return proof;
      } finally {
        await d?.disconnect();
        await client.close();
      }
    },
    validate: (p) => {
      for (const k of [
        "actualBrowserReadonlyHttp",
        "sharedMatrix",
        "sharedHeader",
        "nativeNaN",
        "negativeZero",
        "infinity",
        "nanPayload",
        "all32Slots",
        "finiteLastBatch",
        "hostFixedBatchRows",
        "ungrantedCommandBlocked",
      ])
        assert.equal(p[k], true, k);
      assert.equal(p.profileVersion, 105);
      assert.equal(p.source, "authorized-owner");
      assert.equal(p.nativeUnitFlag, 1);
      assert.equal(p.declaredForceUnit, "lbf");
      assert.equal(p.stride, 6);
      assert.equal(p.optionalBackendsInstalled, 0);
    },
  });
} finally {
  try {
    if (host) {
      assert.equal((await host.close()).forced, false);
      console.log(
        JSON.stringify({
          acknowledgedServerCleanup: true,
          physicalHardware: false,
        }),
      );
    }
  } finally {
    await unlink(runtime).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
    await unlink(path);
    await rmdir(dir);
  }
}
