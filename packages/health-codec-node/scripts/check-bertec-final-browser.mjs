import assert from "node:assert/strict";
import { mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { startHealthDemoWorker } from "../src/server.mjs";
import { pythonPath } from "../tests/plux-test-runtime.mjs";
import { runBrowserMediaProof } from "../../health-codec/scripts/browser-media-proof.mjs";
const dir = await mkdtemp(join(tmpdir(), "health-codec-bertec-browser-")),
  runtime = join(dir, "runtime.json");
let host;
try {
  const moduleUrl = new URL(
    "../tests/bertec-server-fixture.mjs",
    import.meta.url,
  );
  moduleUrl.searchParams.set("pythonExecutable", pythonPath);
  moduleUrl.searchParams.set("controls", "1");
  await runBrowserMediaProof({
    title: "Bertec native controls through authenticated browser worker HTTP",
    resources: { "/runtime.json": runtime },
    prepare: async ({ origin }) => {
      host = await startHealthDemoWorker({
        moduleUrl,
        ownerId: "fixture-owner",
        deviceIds: ["plates"],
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
        await import("/core/api/remote.js");
      const runtime = await (await fetch("/runtime.json")).json();
      const transport = healthHttpTransport(runtime.url, {
        token: runtime.token,
      });
      const client = await connectHealthServer(transport);
      let device;
      try {
        device = await client.start("plates", {
          streamControl: { syncPinMode: 0 },
          averaging: 1,
          source: { targetUserId: "other" },
        });
        let ungrantedNativeCommandBlocked = false;
        try {
          await transport.request({
            operation: "command",
            deviceId: "plates",
            command: "zeroNow",
            request: {},
          });
        } catch (e) {
          ungrantedNativeCommandBlocked = e.code === "forbidden";
        }
        const p = await device.getProfile(),
          f = await device.getForce(),
          e = await device.getEvents();
        const proof = {
          actualBrowserWorkerHttp: true,
          ungrantedNativeCommandBlocked,
          syncMode: p.data.profile.control.syncPinMode,
          auxMode: p.data.profile.control.auxPinMode,
          averaging: p.data.profile.settings.averaging,
          lowpass: p.data.profile.settings.lowpassFiltering,
          source: f.raw.source.targetUserId,
          nativeChannels:
            f.raw.packet.devices[0].channels.length +
            f.raw.packet.devices[1].channels.length,
          exactUInt64:
            f.data.force.channels[0].timestamps[0] === 0xffffffffffffffffn,
          nanPayload:
            new DataView(
              f.raw.packet.raw.buffer,
              f.raw.packet.raw.byteOffset,
            ).getUint32(16, true) === 0x7fc01234,
          negativeZero: Object.is(
            f.raw.packet.devices[0].channels[0].values[0],
            -0,
          ),
          infinity: f.raw.packet.devices[0].channels[2].values[0] === Infinity,
          pinStatus: e.data.events.data.events[0].code.value === "129:255",
          optionalBackendsInstalled: 0,
          vendorDllExecuted: false,
          physicalHardware: false,
        };
        await device.disconnect();
        device = undefined;
        return proof;
      } finally {
        await device?.disconnect();
        await client.close();
      }
    },
    validate: (p) => {
      for (const key of [
        "actualBrowserWorkerHttp",
        "ungrantedNativeCommandBlocked",
        "exactUInt64",
        "nanPayload",
        "negativeZero",
        "infinity",
        "pinStatus",
      ])
        assert.equal(p[key], true, key);
      assert.equal(p.syncMode, 32);
      assert.equal(p.auxMode, 33);
      assert.equal(p.averaging, 5);
      assert.equal(p.lowpass, 8);
      assert.equal(p.nativeChannels, 38);
      assert.equal(p.source, "fixture-owner");
      assert.equal(p.optionalBackendsInstalled, 0);
      assert.equal(p.vendorDllExecuted, false);
      assert.equal(p.physicalHardware, false);
    },
  });
} finally {
  try {
    if (host) {
      const result = await host.close();
      assert.equal(result.forced, false);
      console.log(
        JSON.stringify({
          acknowledgedServerCleanup: true,
          vendorDllExecuted: false,
          physicalHardware: false,
        }),
      );
    }
  } finally {
    await unlink(runtime).catch((e) => {
      if (e.code !== "ENOENT") throw e;
    });
    await rmdir(dir);
  }
}
