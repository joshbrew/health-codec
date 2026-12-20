import test from "node:test";
import assert from "node:assert/strict";
import {
  connectGlasses3,
  glasses3Device,
} from "health-codec/local/tobii-glasses3";
import { createHealthApi } from "health-codec/api";
import {
  source,
  serial,
} from "../../health-codec/tests/fixtures/tobii-glasses3.mjs";
import { startGlasses3WirePeer } from "./glasses3-wire-peer.mjs";
test(
  "real Node-native WebSocket G3API handshake,RPC,subscriptions,HTTP descriptions/logs and common sensor flows",
  { timeout: 15000 },
  async () => {
    const peer = await startGlasses3WirePeer();
    let client, board;
    try {
      client = await connectGlasses3({ url: peer.url });
      assert.equal(
        (await client.get("/system.recording-unit-serial")).data,
        serial,
      );
      assert.equal(
        (await client.describe("/recordings")).data.children[0],
        "01234567-89ab-cdef-0123-456789abcdef",
      );
      assert.deepEqual([...(await client.downloadLogs()).data], [0, 1, 255, 2]);
      assert.equal(
        (await client.describe("/system")).data.properties.counter.range[1],
        9223372036854776000n,
      );
      await client.close();
      board = createHealthApi({
        board: glasses3Device({ url: peer.url, source, serial }),
      }).device("board");
      await board.start({});
      for (const [getter, key] of [
        ["getGaze", "gaze"],
        ["getPupil", "pupil"],
        ["getAccelerometer", "accelerometer"],
        ["getGyroscope", "gyroscope"],
        ["getMagnetometer", "magnetometer"],
        ["getEvents", "events"],
      ]) {
        const r = await board[getter]();
        assert.equal(r.status, "ok");
        assert(r.data[key]);
        assert.equal(r.raw.source.targetUserId, "fixture-owner");
        assert.equal(r.raw.metadata.clock, "native-rudimentary-seconds-no-utc");
        assert(r.raw.native.text.includes("signal"));
      }
      const native = board.api.connection();
      await board.disconnect();
      assert.equal(native.lastCloseResult.forced, false);
      assert.equal(
        peer.requests.filter((r) => r.path === "/rudimentary!keepalive").length,
        6,
      );
    } finally {
      await board?.disconnect();
      await client?.close();
      await peer.close();
    }
  },
);
