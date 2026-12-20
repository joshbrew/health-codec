import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyBertec(
  pythonExecutable,
  { controls = false } = {},
) {
  const moduleUrl = new URL("./bertec-server-fixture.mjs", import.meta.url);
  moduleUrl.searchParams.set("pythonExecutable", pythonExecutable);
  if (controls) moduleUrl.searchParams.set("controls", "1");
  const host = await startHealthDemoWorker({
    moduleUrl,
    ownerId: "fixture-owner",
    deviceIds: ["plates"],
    allowedOrigins: [],
    sockets: false,
  });
  let client, board;
  try {
    assert.equal(
      (
        await fetch(host.url, {
          method: "POST",
          body: encodeHealthWire({ operation: "describe" }),
        })
      ).status,
      401,
    );
    client = await connectHealthServer(host.url, { token: host.token });
    board = await client.start("plates", {
      serialNumbers: ["other"],
      libraryPath: "untrusted.dll",
      source: { targetUserId: "other" },
    });
    const f = await board.getForce();
    assert.equal(f.status, "ok");
    assert.equal(f.raw.source.targetUserId, "fixture-owner");
    assert.equal(f.data.force.channels[0].timestamps[0], 0xffffffffffffffffn);
    assert.equal(f.data.force.channels[0].unit, "N");
    assert.ok(f.data.force.channels[0].values instanceof Float32Array);
    assert.equal(
      new DataView(f.raw.packet.raw.buffer).getUint32(16, true),
      0x7fc01234,
    );
    const t = await board.getTorque();
    assert.equal(t.status, "ok");
    assert.equal(t.data.torque.channels[0].values[0], 203);
    const p = await board.getProfile();
    assert.equal(p.status, "ok");
    assert.equal(p.data.profile.libraryVersion, 0x257);
    assert.equal(p.data.profile.settings.autozeroEnabled, 0);
    if (controls) {
      assert.equal(p.data.profile.control.syncPinMode, 32);
      assert.equal(p.data.profile.control.auxPinMode, 33);
      assert.equal(p.data.profile.settings.averaging, 5);
      assert.equal(p.data.profile.settings.lowpassFiltering, 8);
    }
    const e = await board.getEvents();
    assert.equal(e.status, "ok");
    assert.equal(e.data.events.data.events[0].clock.value, 0xffffffffffffffffn);
    assert.equal(e.data.events.data.events.length, 6);
    await board.disconnect();
    return {
      workerHttp: true,
      startupControls: controls,
      pythonCtypesBoundary: true,
      exactUInt64: true,
      allNativeChannels: true,
      typedForceTorque: true,
      optionalBackends: 0,
      vendorDllExecuted: false,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
