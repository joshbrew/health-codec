import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { connectNatNet, NatNetError } from "health-codec/local/optitrack";
import { connectEmotiBit } from "health-codec/local/emotibit";
export async function verifyOptiTrack() {
  let closed = false;
  const port = {
      ready: Promise.resolve(),
      get closed() {
        return closed;
      },
      async read() {
        throw Error("Unexpected read");
      },
      async close() {
        closed = true;
        return { forced: false };
      },
    },
    source = {
      targetUserId: "fixture-owner",
      connectionId: "lease",
      deviceId: "feed",
      transport: "datagrams",
    },
    owner = await connectEmotiBit({ source, openDatagrams: () => port });
  try {
    await assert.rejects(
      connectNatNet({
        profile: "natnet-4.2",
        source,
        openDatagrams: () => port,
      }),
      (e) => e instanceof NatNetError && e.code === "ownership",
    );
    assert.equal(closed, false);
  } finally {
    await owner.close();
  }
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./optitrack-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["mocap"],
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
    board = await client.start("mocap", {
      profile: "natnet-4.5",
      channels: { emg: [{ kind: "device", id: 99, channel: 0 }] },
      source: { targetUserId: "other" },
    });
    const a = await board.getActivity();
    assert.equal(a.status, "ok");
    assert.equal(a.raw.source.targetUserId, "fixture-owner");
    assert.equal(a.data.activity.cameraMidExposureTicks, 0xffffffffffffffffn);
    assert.equal(a.data.activity.assets[0].markers[0].id, 11);
    assert.equal(a.data.activity.rigidBodies[0].orientation[3], 0.75);
    const e = await board.getEmg();
    assert.equal(e.status, "ok");
    const c = e.data.emg.channels[0];
    assert.equal(c.id, 3);
    assert.ok(c.samples instanceof Float32Array);
    assert.ok(Number.isNaN(c.samples[0]));
    assert.ok(Object.is(c.samples[1], -0));
    assert.equal(c.samples[2], Infinity);
    assert.deepEqual([...c.finite], [0, 1, 0]);
    const profile = await board.getProfile();
    assert.equal(profile.status, "ok");
    assert.equal(profile.data.profile.length, 8);
    assert.equal(profile.data.profile[1].body.name, "Body🙂");
    assert.equal(profile.data.profile[7].raw.at(-1), 255);
    const event = await board.getEvents();
    assert.equal(event.status, "ok");
    assert.equal(event.data.events.data.events[0].clock.value, -2147483648);
    assert.equal(event.data.events.data.events[0].clock.unit, "frame");
    assert.equal(event.data.events.done, false);
    await board.disconnect();
    return {
      workerHttp: true,
      actualUdp: true,
      actualMulticast: true,
      sharedFeedLease: true,
      typedModels: true,
      exactNumericWire: true,
      canonicalEvents: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
