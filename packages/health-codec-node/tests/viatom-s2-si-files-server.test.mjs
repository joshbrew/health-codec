import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { encodeHealthWire } from "health-codec/rpc/wire";
test(
  "S2 both sleep layouts/classic and all three Si stored models retain own types/raw identity across authenticated worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-s2-si-files-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: [
          "header80",
          "trailer88",
          "s2",
          "si-po6",
          "si-po2",
          "si-po4",
        ],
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
      for (const layout of ["header80", "trailer88"]) {
        const d = await client.start(layout),
          m = (await d.getProfile()).data.profile;
        assert.equal(m.model, "BBSM S2");
        assert.equal(m.sdkModelId, 65);
        assert.equal(m.layout, layout);
        const s = await d.getSleep();
        assert.ok(s.data.sleep.samples.sleepFlagsRaw instanceof Uint8Array);
        assert.deepEqual(
          [...s.data.sleep.samples.sleepFlagsRaw],
          [0x21, 0xfe, 0x0f],
        );
        assert.equal(s.raw.kind, "oxy-sleep-data");
        assert.equal(s.raw.source.targetUserId, "fixture-owner");
      }
      for (const [model, id] of [
        ["BBSM S2", 65],
        ["Si PO6", 120],
        ["Si PO2", 130],
        ["Si PO4", 174],
      ]) {
        const d = await client.start(
            model === "BBSM S2"
              ? "s2"
              : model.toLowerCase().replaceAll(" ", "-"),
          ),
          m = (await d.getProfile()).data.profile;
        assert.equal(m.model, model);
        assert.equal(m.sdkModelId, id);
        assert.equal(m.recording.family, "oxy");
        const r = await d.getHeartRate();
        assert.ok(r.data.heartRate.values instanceof Uint16Array);
        assert.deepEqual([...r.data.heartRate.values], [65, 65535]);
        assert.ok(r.raw.block.raw instanceof Uint8Array);
      }
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
