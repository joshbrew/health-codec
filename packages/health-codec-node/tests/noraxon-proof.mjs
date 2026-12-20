import assert from "node:assert/strict";
import { createServer } from "node:http";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function verifyNoraxon() {
  const paths = [],
    sockets = new Set();
  let index = 0;
  const mr = createServer((request, response) => {
    paths.push(request.url);
    response.setHeader("content-type", "application/json");
    if (request.url === "/headers")
      response.end(
        JSON.stringify({
          ver: 1,
          headers: [
            {
              index: 0,
              id: "EMG-1",
              name: "EMG",
              type: "real.emg",
              device: "Ultium",
              units: "mV",
              samplerate: 2000,
              timestamp0_pc_us: 11111111,
              ppm: 10,
            },
            {
              index: 1,
              id: "IMU-1",
              name: "Acceleration",
              type: "vector3.accel",
              device: "Ultium Motion",
              units: "g",
              samplerate: 100,
            },
          ],
          vendorExtra: "kept",
        }),
      );
    else if (request.url === "/enable/all") response.end('{"enabled":true}');
    else if (request.url === "/samples") {
      response.write(
        '{"channels":[{"index":0,"sampleindex":' +
          index +
          ',"samples":[-0,1.2500,-4]},{"index":1,"sampleindex":' +
          index +
          ',"samples":[1,2,3]}]',
      );
      response.end(',"vendorExtra":"unmodified"}');
      index += 3;
    } else {
      response.statusCode = 404;
      response.end("{}");
    }
  });
  mr.on("connection", (s) => {
    sockets.add(s);
    s.on("close", () => sockets.delete(s));
  });
  await new Promise((resolve, reject) => {
    mr.once("error", reject);
    mr.listen(0, "127.0.0.1", resolve);
  });
  let host, client, board;
  try {
    const moduleUrl = new URL("./noraxon-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set(
      "mrUrl",
      `http://127.0.0.1:${mr.address().port}`,
    );
    host = await startHealthDemoWorker({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["board"],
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
    board = await client.start("board", {
      url: "http://untrusted.invalid",
      source: { targetUserId: "forged" },
      channelControl: "external",
    });
    assert.deepEqual(paths, ["/headers", "/enable/all"]);
    const r = await board.getEmg();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.source.targetUserId, "fixture-owner");
    assert.equal(r.raw.source.deviceId, "board");
    assert(r.data.emg.channels[0].values instanceof Float64Array);
    assert(Object.is(r.data.emg.channels[0].values[0], -0));
    assert(r.raw.samples.raw.text.includes("1.2500"));
    assert.equal(r.raw.samples.raw.json.vendorExtra, "unmodified");
    assert.equal(r.raw.channels.length, 2);
    assert.equal(r.data.emg.channels[0].timing.timestamp0_pc_us, 11111111);
    const a = await board.getAccelerometer();
    assert.equal(a.status, "ok");
    assert.equal(a.data.accelerometer.channels[0].timing, null);
    assert.deepEqual([...a.data.accelerometer.channels[0].values], [1, 2, 3]);
    await board.disconnect();
    assert(!paths.includes("/disable/all"));
    return {
      actualMrHttpLoopback: true,
      workerHttp: true,
      typedScalarVector: true,
      exactResponseText: true,
      hostPinnedSource: true,
      noAutomaticDisable: true,
      optionalBackends: 0,
      physicalHardware: false,
      licensedMR: false,
    };
  } finally {
    await board?.disconnect();
    await client?.close();
    await host?.close();
    for (const s of sockets) s.destroy();
    await new Promise((r) => mr.close(r));
  }
}
