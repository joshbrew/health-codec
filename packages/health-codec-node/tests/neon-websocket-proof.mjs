import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
import {
  neonWebSocketSimulator,
  tunnelRtp,
} from "./fixtures/neon-websocket-simulator.mjs";
export async function verifyNeonWebSocket() {
  const sim = await neonWebSocketSimulator({ fragmentWebSocket: true });
  let host, client, eye;
  try {
    const moduleUrl = new URL(
      "./neon-websocket-server-fixture.mjs",
      import.meta.url,
    );
    moduleUrl.searchParams.set("origin", sim.origin);
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["eyes"],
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
    eye = await client.start("eyes");
    const readings = [];
    for await (const response of eye.stream("gaze")) {
      assert.equal(response.status, "ok");
      readings.push(...response.raw.readings);
      if (readings.length === 2) break;
    }
    assert.equal(readings[0].timestampUnixNs, 1791011200500000000n);
    assert.equal(readings[1].timestampUnixNs, 1791011200505000000n);
    assert.equal(readings[0].source.targetUserId, "fixture-owner");
    assert.deepEqual([...readings[0].packet.raw], [...tunnelRtp()]);
    assert.equal(readings[0].data.x, 320.25);
    await eye.disconnect();
    assert(sim.commands.some((c) => c.method === "TEARDOWN"));
    return {
      actualWebSocket: true,
      workerHttp: true,
      nativeBigintClocks: true,
      exactRtpBytes: true,
      teardown: true,
      optionalBackends: 0,
    };
  } finally {
    await eye?.disconnect();
    await client?.close();
    await host?.close();
    await sim.close();
  }
}
