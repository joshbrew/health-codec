import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "gzip integrity/source/raw wrappers,SA2 sentinels and native session annotations survive acquisition-worker HTTP;bad CRC withholds readiness",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/resmed-integrity-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: ["sessions", "sa2", "tcv", "corrupt"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const sessions = await client.start("sessions"),
        r = await sessions.getProfile(),
        report = r.data.profile;
      assert.equal(report.allFilesAssociated, true);
      assert.equal(report.str.container.metadata.integrity.status, "matched");
      assert.ok(report.str.container.raw instanceof Uint8Array);
      assert.equal(report.str.records[0].raw.container.kind, "gzip");
      assert.ok(
        report.files.every((f) => f.container.metadata.kind === "gzip"),
      );
      assert.equal(
        report.files.find((f) => f.file.kind === "EVE").records[0].record
          .signals[0].annotations[1].durationSeconds,
        1.5,
      );
      assert.equal(report.source.deviceId, "host-selected-pap");
      const sa2 = await client.start("sa2"),
        h = await sa2.getHeartRate();
      assert.deepEqual([...h.data.heartRate.channels[0].digital], [-1, 72]);
      assert.equal(
        h.raw.container.integrity.algorithm,
        "gzip-trailer-crc32-and-isize",
      );
      assert.equal(h.raw.source.targetUserId, "synthetic-owner");
      assert.equal(h.raw.container.raw, undefined);
      assert.ok(h.raw.record.signals[0].raw instanceof Uint8Array);
      const tcv = await client.start("tcv"),
        codes = await tcv.getRespiration();
      assert.deepEqual(
        [...codes.data.respiration.channels[0].digital],
        [0, 1, 5, 32767, -1],
      );
      assert.equal(codes.raw.container.integrity.status, "matched");
      await assert.rejects(client.start("corrupt"));
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
