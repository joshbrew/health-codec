import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { connectMvn, MvnError } from "health-codec/local/xsens";
import { connectEmotiBit } from "health-codec/local/emotibit";
export async function verifyMvn() {
  let closed = false;
  const port = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    async read() {
      throw Error("Unexpected acquisition");
    },
    async close() {
      closed = true;
      return { forced: false };
    },
  };
  const source = {
    targetUserId: "fixture-owner",
    connectionId: "cross-source",
    deviceId: "shared-feed",
    transport: "host-datagrams",
  };
  const owner = await connectEmotiBit({ source, openDatagrams: () => port });
  try {
    await assert.rejects(
      connectMvn({
        profile: "mvn2019-cpp68",
        characterId: 7,
        source,
        openDatagrams: () => port,
      }),
      (e) => e instanceof MvnError && e.code === "ownership",
    );
    assert.equal(closed, false);
  } finally {
    await owner.close();
  }
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./xsens-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["mvn"],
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
    board = await client.start("mvn", {
      characterId: 9,
      source: { targetUserId: "other" },
      udp: { localPort: 9999 },
    });
    const activity = await board.getActivity();
    assert.equal(activity.status, "ok");
    assert.equal(activity.data.activity.kind, "quaternion");
    assert.equal(activity.raw.packet.header.characterId, 7);
    assert.equal(activity.raw.source.targetUserId, "fixture-owner");
    assert.equal(activity.raw.completeness, "datagram-only");
    assert.ok(activity.raw.packet.raw instanceof Uint8Array);
    assert.ok(Number.isNaN(activity.data.activity.segments[0].position[0]));
    assert.ok(Object.is(activity.data.activity.segments[0].position[1], -0));
    assert.equal(activity.data.activity.segments[0].position[2], Infinity);
    assert.equal(activity.data.activity.segments[0].finite, false);
    assert.equal(activity.raw.packet.header.fragmentIndex, 2);
    assert.equal(
      new DataView(activity.raw.packet.raw.buffer).getUint32(28),
      0x7fc01234,
    );
    for (const getter of [
      "getAccelerometer",
      "getGyroscope",
      "getMagnetometer",
    ]) {
      const r = await board[getter]();
      assert.equal(r.status, "ok");
      const metric = getter.slice(3, 4).toLowerCase() + getter.slice(4);
      assert.equal(r.data[metric].readings[0].unit, "native-unspecified");
    }
    const profile = await board.getProfile();
    assert.equal(profile.status, "ok");
    assert.equal(profile.data.profile.kind, "metadata");
    const events = await board.getEvents();
    assert.equal(events.status, "ok");
    assert.equal(events.data.events.data.events[0].code.value, "12:34:56.789");
    assert.equal(events.data.events.done, false);
    await board.disconnect();
    return {
      workerHttp: true,
      actualUdp: true,
      canonicalEvents: true,
      sourcePins: true,
      crossSourceFeedLease: true,
      nonfiniteWireValues: true,
      optionalBackends: 0,
      physicalHardware: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host.close();
  }
}
