import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
export async function proveSmartingHttp() {
  const host = await startHealthDemoWorker({
    moduleUrl: new URL("./smarting-server-fixture.mjs", import.meta.url),
    ownerId: "fixture-owner",
    deviceIds: ["float32", "double64", "string", "int32"],
    allowedOrigins: [],
    sockets: false,
  });
  let client;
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
    for (const format of ["float32", "double64"]) {
      const board = await client.start(format, {}),
        ArrayType = format === "double64" ? Float64Array : Float32Array;
      const eeg = await board.getEeg();
      assert.equal(eeg.status, "ok");
      assert.ok(eeg.raw.batch.channels[0].values instanceof ArrayType);
      assert.equal(
        eeg.raw.batch.channels[0].values[0],
        format === "double64" ? 16777217 : 16777216,
      );
      assert.equal(eeg.raw.batch.channels.length, 12);
      assert.deepEqual([...eeg.raw.batch.timestamps], [15.5, 15.25, 15.25]);
      assert.equal(eeg.raw.batch.source.targetUserId, "fixture-owner");
      assert.ok(
        eeg.raw.smarting.descriptor.metadata.xml.includes("preserve-original"),
      );
      for (const [metric, getter, row] of [
        ["gyroscope", "getGyroscope", 4],
        ["accelerometer", "getAccelerometer", 5],
        ["magnetometer", "getMagnetometer", 8],
      ]) {
        const r = await board[getter]();
        assert.equal(r.status, "ok");
        assert.ok(r.data[metric].x instanceof ArrayType);
        assert.deepEqual(r.data[metric].x, r.raw.batch.channels[row].values);
        assert.equal(r.data[metric].sampleRateHz, 500);
      }
      const p = await board.getProfile();
      assert.equal(p.data.profile.channels.length, 12);
      await assert.rejects(board.command("startAcquisition", {}));
      await board.disconnect();
    }
    return {
      authenticatedWorkerHttp: true,
      bothNativeFloatFormats: true,
      mixedMotionRows: true,
      allNativeRowsAndXml: true,
      originalTimestamps: true,
      canonicalWireOnly: true,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  } finally {
    await client?.close();
    await host.close();
  }
}
