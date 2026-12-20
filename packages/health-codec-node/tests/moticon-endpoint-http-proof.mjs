import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function proveMoticonEndpointHttp() {
  let host, client, d;
  try {
    host = await startHealthDemoWorker({
      moduleUrl: new URL(
        "./moticon-endpoint-server-fixture.mjs",
        import.meta.url,
      ),
      ownerId: "moticon-owner",
      deviceIds: ["insole"],
      allowedOrigins: [],
      sockets: false,
    });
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
    // The canonical server supplies its own configured setup and ignores client setup.
    d = await client.start("insole", {
      tcp: { localAddress: "not-an-ip", localPort: -1 },
    });
    assert.equal((await d.getProfile()).data.profile.schema, "not-provided");
    const expected = [
      [0, 2, 8, 1],
      [0, 0],
      [0, 4, 255, 128, 0, 7],
    ];
    for (let i = 0; i < expected.length; i++) {
      const r = await d.getActivity();
      assert.equal(r.status, "ok");
      assert.ok(r.raw.frame.raw instanceof Uint8Array);
      assert.ok(r.raw.frame.payload instanceof Uint8Array);
      assert.deepEqual([...r.raw.frame.raw], expected[i]);
      assert.deepEqual(
        [...r.data.activity.frame.payload],
        expected[i].slice(2),
      );
      assert.equal(r.raw.receivedPacketIndex, i);
      assert.equal(r.raw.source.targetUserId, "moticon-owner");
      assert.equal(r.raw.source.deviceId, "insole");
      assert.ok(Number.isFinite(r.raw.receivedTimeMs));
    }
    await assert.rejects(d.command("write", new Uint8Array([8, 1])));
    assert.equal((await d.getPressure()).status, "unsupported");
    await d.disconnect();
    d = undefined;
    // Reopen constructs a fresh listener/source session;the previous phone must not survive.
    d = await client.start("insole", {});
    assert.equal((await d.getActivity()).raw.receivedPacketIndex, 0);
    return {
      actualTcpListener: true,
      authenticatedWorkerHttp: true,
      syntheticPhone: true,
      exactAllEnvelopeBytes: true,
      typedRawPayload: true,
      emptyEnvelopePreserved: true,
      sourcePinned: true,
      localOrder: true,
      hostReceiptOnly: true,
      hostPolicyPinned: true,
      ungrantedWriteRejected: true,
      reopen: true,
      canonicalWireOnly: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  } finally {
    await d?.disconnect();
    await client?.close();
    await host?.close();
  }
}
