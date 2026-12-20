import assert from "node:assert/strict";
import { mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startHealthDemoWorker } from "../src/server.mjs";
import { runBrowserMediaProof } from "../../health-codec/scripts/browser-media-proof.mjs";
import { movie } from "../../health-codec/tests/fixtures/tekscan.mjs";
const dir = await mkdtemp(join(tmpdir(), "health-codec-tekscan-browser-")),
  path = join(dir, "synthetic.csv"),
  runtime = join(dir, "runtime.json");
let host;
try {
  await writeFile(path, movie());
  const moduleUrl = new URL(
    "../tests/tekscan-server-fixture.mjs",
    import.meta.url,
  );
  moduleUrl.searchParams.set("path", path);
  await runBrowserMediaProof({
    title: "Tekscan browser to authenticated readonly worker HTTP",
    resources: { "/runtime.json": runtime },
    prepare: async ({ origin }) => {
      host = await startHealthDemoWorker({
        moduleUrl,
        ownerId: "authorized-owner",
        deviceIds: ["foot"],
        sockets: false,
        allowedOrigins: [origin],
      });
      await writeFile(
        runtime,
        JSON.stringify({ url: host.url, token: host.token }),
      );
    },
    proof: async () => {
      const { connectHealthServer } = await import("/core/api/remote.js"),
        runtime = await (await fetch("/runtime.json")).json();
      const client = await connectHealthServer(runtime.url, {
        token: runtime.token,
      });
      let device;
      try {
        device = await client.start("foot", {
          path: "replacement",
          source: { targetUserId: "other" },
        });
        const p = await device.getProfile(),
          a = await device.getPressure(),
          b = await device.getActivity();
        const proof = {
          actualBrowserReadonlyHttp: true,
          profileRows: p.data.profile.rows,
          source: a.raw.source.targetUserId,
          unit: a.data.pressure.unit,
          sharedFrame: a.data.pressure.frame === a.raw.frame,
          nativeB: a.raw.frame.cells[0] === "B",
          negativeZero: Object.is(a.raw.frame.cells[2], -0),
          nan: Number.isNaN(a.raw.frame.cells[4]),
          infinity: a.raw.frame.cells[5] === Infinity,
          bigintExact: b.raw.frame.cells[0] === 9007199254740993n,
          blank: b.raw.frame.cells[2] === "",
          missingElapsed: b.raw.frame.elapsedSeconds === undefined,
          finiteLastFrame: b.raw.done,
          physicalHardware: false,
          optionalBackendsInstalled: 0,
        };
        await device.disconnect();
        device = undefined;
        return proof;
      } finally {
        await device?.disconnect();
        await client.close();
      }
    },
    validate: (r) => {
      for (const k of [
        "actualBrowserReadonlyHttp",
        "nativeB",
        "negativeZero",
        "nan",
        "infinity",
        "bigintExact",
        "blank",
        "missingElapsed",
        "finiteLastFrame",
        "sharedFrame",
      ])
        assert.equal(r[k], true, k);
      assert.equal(r.source, "authorized-owner");
      assert.equal(r.profileRows, 2);
      assert.equal(r.unit, "PSI");
    },
  });
  assert.equal((await host.stats()).pending, 0);
  assert.equal((await host.close()).forced, false);
  host = undefined;
  console.log(
    JSON.stringify({
      acknowledgedWorkerCleanup: true,
      physicalHardware: false,
    }),
  );
} finally {
  await host?.close();
  await unlink(runtime).catch(() => {});
  await unlink(path);
  await rmdir(dir);
}
