import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function proveMendiHttp() {
  let host, client, session;
  try {
    host = await startHealthDemoWorker({
      moduleUrl: new URL("./mendi-server-fixture.mjs", import.meta.url),
      ownerId: "synthetic-owner",
      deviceIds: ["head"],
      sockets: false,
      allowedOrigins: [],
    });
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "list" }),
        })
      ).status,
      401,
    );
    client = await connectHealthServer(host.url, { token: host.token });
    session = await client.start("head", {
      deviceId: "remote-replacement",
      controls: ["optical"],
    });
    const r = await session.getNirs();
    assert.equal(r.status, "ok");
    assert.equal(r.data.nirs.channels.left.ir, 2147483647);
    assert.ok(r.raw.packet.raw instanceof Uint8Array);
    assert.equal(r.raw.source.targetUserId, "synthetic-owner");
    assert.equal(r.raw.clock.kind, "host-receipt");
    const adc = await session.command("readMessage", { kind: "adc" });
    assert.equal(adc.status, "ok");
    assert.equal(adc.data.packet.kind, "adc");
    assert.deepEqual(adc.data.packet.present, []);
    await assert.rejects(
      session.command("setOpticalEnabled", { enabled: true }),
      (e) => e.code === "forbidden",
    );
    await session.disconnect();
    session = undefined;
    await client.close();
    client = undefined;
    assert.equal((await host.stats()).pending, 0);
    const close = await host.close();
    host = undefined;
    assert.equal(close.forced, false);
    return {
      authenticatedWorkerHttp: true,
      hostSetupAndOwnerPinned: true,
      canonicalTypedRaw: true,
      hostReceiptClock: true,
      explicitReadCommand: true,
      unregisteredControlForbidden: true,
      cleanHostClose: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  } finally {
    await session?.disconnect().catch(() => {});
    await client?.close().catch(() => {});
    await host?.close();
  }
}
