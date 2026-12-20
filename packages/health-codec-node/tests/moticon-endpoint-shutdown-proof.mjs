import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { openMoticonEndpointTcpPort } from "health-codec-node/moticon/endpoint";
export async function proveMoticonEndpointShutdown() {
  const binding = {
    localAddress: "127.0.0.1",
    localPort: 0,
    remote: { address: "127.0.0.1" },
  };
  const reservation = openMoticonEndpointTcpPort(binding);
  await reservation.ready;
  const port = reservation.address().port;
  await reservation.close();
  const moduleUrl = new URL(
    "./moticon-endpoint-server-fixture.mjs",
    import.meta.url,
  );
  moduleUrl.searchParams.set("port", String(port));
  let host, client, rebound;
  try {
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "shutdown-owner",
      deviceIds: ["insole"],
      allowedOrigins: [],
      sockets: false,
    });
    client = await connectHealthServer(host.url, { token: host.token });
    const d = await client.start("insole", {});
    for (let i = 0; i < 3; i++)
      assert.equal((await d.getActivity()).status, "ok");
    const pending = d.getActivity().then(
      (r) => r.status,
      () => "transport-closed",
    );
    await new Promise((r) => setTimeout(r, 20));
    const receipt = await host.close();
    assert.equal(receipt.forced, false);
    assert.notEqual(await pending, "ok");
    rebound = openMoticonEndpointTcpPort({ ...binding, localPort: port });
    await rebound.ready;
    assert.equal((await rebound.close()).forced, false);
    return {
      actualServerWorkerShutdown: true,
      pendingReadSettled: true,
      actualListenerPortRebound: true,
      syntheticPhone: true,
      forced: false,
      physicalHardware: false,
    };
  } finally {
    await rebound?.close();
    await client?.close().catch(() => {});
    await host?.close();
  }
}
