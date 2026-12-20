import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
test(
  "ResMed session/identity/annotation evidence and original arrays survive acquisition-worker HTTP;unacknowledged cleanup withholds readiness",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/resmed-sessions-server.mjs",
          import.meta.url,
        ),
        ownerId: "synthetic-owner",
        deviceIds: ["pap", "rejected"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const pap = await client.start("pap"),
        r = await pap.getProfile(),
        report = r.data.profile;
      assert.equal(report.kind, "resmed-session-report");
      assert.equal(report.complete, true);
      assert.equal(report.allFilesAssociated, true);
      assert.equal(report.sessions.length, 4);
      assert.equal(report.str.reportedSerial.values[0], "00001234");
      assert.equal(
        report.identification.data.reported.serialNumber.value,
        "00001234",
      );
      assert.equal(report.source.deviceId, "host-selected-pap");
      assert.equal(report.source.targetUserId, "synthetic-owner");
      assert.ok(
        report.str.records[0].data.mask.fields.on[0].digital instanceof
          Int16Array,
      );
      assert.deepEqual(
        [...report.str.records[0].data.mask.fields.on[0].digital],
        [60, 180],
      );
      assert.ok(report.str.records[0].raw.header.raw instanceof Uint8Array);
      const events = report.files.find((f) => f.file.kind === "EVE");
      assert.equal(events.status, "partitioned");
      assert.equal(events.segments[0].endSeconds, 3601.5);
      assert.equal(
        events.records[0].record.signals[0].annotations[1].durationSeconds,
        1.5,
      );
      assert.ok(events.records[0].record.signals[0].raw instanceof Uint8Array);
      assert.equal(r.raw.kind, "resmed-session-report");
      await assert.rejects(client.start("rejected"));
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
