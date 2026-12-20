import { test } from "node:test";
import assert from "node:assert/strict";
import {
  startHealthDemoServer,
  startHealthDemoWorker,
} from "../src/server.mjs";
import { connectHealthServer } from "health-codec/api/remote";
for (const [name, start] of [
  ["http", startHealthDemoServer],
  ["worker-http", startHealthDemoWorker],
])
  test(`BIDS ${name}: host-owned inventory exposes common metadata/raw/provenance over authenticated HTTP`, async () => {
    const host = await start({
      moduleUrl: new URL("./bids-server-fixture.mjs", import.meta.url),
      ownerId: "fixture-owner",
      deviceIds: ["bids"],
      allowedOrigins: [],
      sockets: false,
    });
    let client;
    try {
      client = await connectHealthServer(host.url, { token: host.token });
      const study = await client.start("bids"),
        path = "sub-01/func/sub-01_task-rest_bold.nii",
        r = await study.getImaging({ path });
      assert.equal(r.status, "ok");
      const data = r.data.imaging;
      assert.equal(data.data.EchoTime, 0.03);
      assert.equal(data.data.RepetitionTime, 2);
      assert.equal(data.data.Custom.vendor, "unchanged");
      assert.equal(data.origins.EchoTime.path, "task-rest_bold.json");
      assert.ok(data.sidecars[0].raw instanceof Uint8Array);
      assert.equal(
        JSON.parse(new TextDecoder().decode(data.sidecars[0].raw)).EchoTime,
        0.03,
      );
      const denied = await study.getImaging({ path: "../outside.json" });
      assert.equal(denied.status, "source-error");
      let count = 0;
      for await (const row of study.stream("imaging", [{ path }, { path }])) {
        assert.equal(
          row.data.imaging.origins.RepetitionTime.path,
          "sub-01/func/sub-01_task-rest_bold.json",
        );
        count++;
      }
      assert.equal(count, 2);
    } finally {
      await client?.close();
      await host.close();
    }
  });
