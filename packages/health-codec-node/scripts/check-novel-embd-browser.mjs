import assert from "node:assert/strict";
import { mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startHealthDemoWorker } from "../src/server.mjs";
import { runBrowserMediaProof } from "../../health-codec/scripts/browser-media-proof.mjs";
const dir = await mkdtemp(join(tmpdir(), "novel-embd-browser-")),
  runtime = join(dir, "runtime.json");
let host;
try {
  await runBrowserMediaProof({
    title: "Novel embd analog recipe through canonical authenticated HTTP",
    resources: { "/runtime.json": runtime },
    prepare: async ({ origin }) => {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "../tests/novel-embd-server-fixture.mjs",
          import.meta.url,
        ),
        ownerId: "authorized-owner",
        deviceIds: ["embd"],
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
        d = await client.start("embd", {
          address: { deviceSerialNumber: 1 },
          calibration: { zero: 0, scale: 1 },
          source: { targetUserId: "other" },
        });
        const p = await d.getProfile(),
          r = await d.getForce();
        let denied = false;
        try {
          await transport.request({
            operation: "command",
            deviceId: "embd",
            command: "zero",
            request: {},
          });
        } catch (e) {
          denied = e.code === "forbidden";
        }
        const s = r.data.force;
        return {
          actualBrowserHttp: true,
          hostAddressPinned:
            p.data.profile.address.deviceSerialNumber === 123456,
          hostCalibrationPinned:
            s.values[0] === 2500 && s.calibration.scale === 2000,
          rawVolts:
            r.raw.events[0].args[0] === 1.25 && s.nativeValues[0] === 1.25,
          negativeZero:
            Object.is(s.values[1], -0) &&
            Object.is(r.raw.events[1].args[0], -0),
          rangeExcursionsPreserved:
            s.values[2] === 5200 && s.nativeValues[2] === 2.6,
          nonfinitePreserved:
            Number.isNaN(s.values[3]) &&
            Number.isNaN(r.raw.events[3].args[0]) &&
            s.finite[3] === 0,
          clockUnspecified: s.clock.kind === "unspecified",
          hostReceiptTimes:
            s.receivedTimeMs[0] === r.raw.events[0].receivedTimeMs,
          sourcePinned: r.raw.source.targetUserId === "authorized-owner",
          ungrantedCommandBlocked: denied,
          syntheticSdk: true,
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
        "actualBrowserHttp",
        "hostAddressPinned",
        "hostCalibrationPinned",
        "rawVolts",
        "negativeZero",
        "rangeExcursionsPreserved",
        "nonfinitePreserved",
        "clockUnspecified",
        "hostReceiptTimes",
        "sourcePinned",
        "ungrantedCommandBlocked",
        "syntheticSdk",
      ])
        assert.equal(p[k], true, k);
      assert.equal(p.optionalBackendsInstalled, 0);
      assert.equal(p.physicalHardware, false);
    },
  });
} finally {
  try {
    if (host) assert.equal((await host.close()).forced, false);
  } finally {
    await unlink(runtime).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
    await rmdir(dir);
  }
}
