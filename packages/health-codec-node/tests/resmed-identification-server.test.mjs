import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { identificationJson } from "../../health-codec/tests/fixtures/resmed-identification.mjs";
test(
  "ResMed JSON/TGT profiles and shared EDF owner retain source/raw/bigint/counts over acquisition-worker HTTP,with clean-close gating",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/resmed-identification-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: ["json", "tgt", "numeric", "rejected"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const json = await client.start("json"),
        j = await json.getProfile();
      assert.equal(j.data.profile.format, "json");
      assert.equal(j.data.profile.reported.serialNumber.value, "00001234");
      assert.equal(j.data.profile.product.Unknown.counter, 9007199254740993n);
      assert.equal(j.data.profile.sourceText, identificationJson);
      assert.ok(j.data.profile.raw instanceof Uint8Array);
      assert.equal(j.raw.source.deviceId, "host-selected-pap");
      assert.equal(j.raw.source.targetUserId, "synthetic-owner");
      assert.equal(j.raw.close.forced, false);
      assert.equal(j.raw.complete, true);
      const tgt = await client.start("tgt"),
        t = await tgt.getProfile();
      assert.equal(t.data.profile.reported.serialNumber.value, "THIRD");
      assert.equal(t.data.profile.reported.productName.value, "S9_(AutoSet)");
      assert.deepEqual(t.data.profile.duplicateKeys, ["SRN"]);
      assert.equal(t.data.profile.lines[0].ending, "crlf");
      const numeric = await client.start("numeric"),
        r = await numeric.getRespiration();
      assert.ok(r.data.respiration.channels[0].digital instanceof Int16Array);
      assert.deepEqual(
        r.data.respiration.channels[0].digital,
        Int16Array.of(-32768, -1, 0, 32767),
      );
      assert.equal(r.raw.header.format, "edf");
      await assert.rejects(client.start("rejected"));
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
