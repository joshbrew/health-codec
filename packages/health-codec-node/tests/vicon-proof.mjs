import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import { connectViconOsc, ViconError } from "health-codec/local/vicon";
import { connectEmotiBitOsc } from "health-codec/local/emotibit";
export async function verifyVicon() {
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
      deviceId: "selected",
      transport: "datagrams",
    };
  const owner = await connectEmotiBitOsc({ source, openDatagrams: () => port });
  try {
    await assert.rejects(
      connectViconOsc({
        profile: "tracker-4.3-osc",
        source,
        openDatagrams: () => port,
      }),
      (e) => e instanceof ViconError && e.code === "ownership",
    );
    assert.equal(closed, false);
  } finally {
    await owner.close();
  }
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./vicon-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["tracker"],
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
    board = await client.start("tracker", {
      source: { targetUserId: "other" },
      channels: {
        emg: [{ device: "other", output: "other", component: "other" }],
      },
      udp: { localPort: 9999 },
    });
    const activity = await board.getActivity();
    assert.equal(activity.status, "ok");
    assert.equal(activity.raw.source.targetUserId, "fixture-owner");
    assert.deepEqual(
      activity.data.activity.records.map((x) => x.kind),
      ["segment", "marker"],
    );
    assert.equal(activity.raw.packet.frame.frameNumber, 9223372036854775807n);
    assert.equal(
      activity.raw.packet.messages[0].bundleTimeTags[0],
      0x123456789abcdef0n,
    );
    assert.equal(activity.raw.packet.completeness, "datagram-only");
    const signal = await board.getEmg();
    assert.equal(signal.status, "ok");
    assert.equal(signal.data.emg.channels[0].device, "EMG");
    const channel = signal.data.emg.channels[0];
    assert.ok(channel.samples instanceof Float32Array);
    assert.ok(Number.isNaN(channel.samples[0]));
    assert.ok(Object.is(channel.samples[1], -0));
    assert.equal(channel.samples[2], Infinity);
    assert.deepEqual([...channel.finite], [0, 1, 0]);
    assert.equal(
      new DataView(
        channel.native.argumentPayload.buffer,
        channel.native.argumentPayload.byteOffset,
      ).getUint32(4),
      0x7fc01234,
    );
    const pressure = await board.getPressure();
    assert.equal(pressure.status, "ok");
    assert.deepEqual(
      [...pressure.data.pressure.channels[0].samples],
      [500.25, 501.75],
    );
    const event = await board.getEvents();
    assert.equal(event.status, "ok");
    assert.equal(
      event.data.events.data.events[0].clock.value,
      9223372036854775807n,
    );
    assert.equal(event.data.events.done, false);
    await board.disconnect();
    return {
      workerHttp: true,
      actualUdp: true,
      sharedFeedLease: true,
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
