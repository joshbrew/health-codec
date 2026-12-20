import test from "node:test";
import assert from "node:assert/strict";
import { startHealthDemoWorker } from "health-codec-node/server";
import { connectHealthServer } from "health-codec/api/remote";
import { bs1StoredBytes } from "../../health-codec/tests/fixtures/viatom-bs1-records.mjs";
test(
  "BS1 directories/native and saved files retain exact bytes, source identity and END/close receipts over acquisition-worker HTTP",
  { timeout: 15000 },
  async () => {
    let host, client;
    try {
      host = await startHealthDemoWorker({
        moduleUrl: new URL(
          "./fixtures/viatom-bs1-records-server.mjs",
          import.meta.url,
        ),
        ownerId: "fixture-owner",
        deviceIds: ["directory", "stored", "saved", "bad"],
        allowedOrigins: [],
        sockets: false,
      });
      client = await connectHealthServer(host.url, { token: host.token });
      const directory = await client.start("directory"),
        list = (await directory.getEvents()).raw.data;
      assert.equal(list.kind, "file-list");
      assert.deepEqual(
        list.files[0].raw.slice(0, 3),
        Uint8Array.of(255, 128, 65),
      );
      assert.equal(list.files[0].sdkName, "\uffff\uff80A");
      assert.equal(list.files[0].utf8.value, null);
      for (const id of ["stored", "saved"]) {
        const d = await client.start(id),
          e = await d.getEvents();
        assert.equal(e.data.events.done, true);
        assert.deepEqual(e.raw.data.content, bs1StoredBytes());
        assert.ok(e.raw.data.content instanceof Uint8Array);
        assert.equal(e.raw.data.layout, "sdk139-uninterpreted-content");
        assert.equal(e.raw.source.targetUserId, "fixture-owner");
        assert.equal(e.raw.source.connectionId, "bs1-record-fixture");
        if (id === "stored") {
          assert.equal(e.raw.acquisition.metadata.fileReadClosed, true);
          assert.equal(e.raw.acquisition.close.linkClosed, true);
          assert.equal(e.raw.acquisition.close.forced, false);
          assert.equal(e.raw.acquisition.download.end.command, 244);
          assert.deepEqual(
            e.raw.acquisition.download.end.payload,
            Uint8Array.of(167),
          );
        } else assert.equal(e.raw.acquisition, null);
        const p = await d.getProfile();
        assert.equal(p.data.profile.byteLength, 67);
        assert.equal(p.data.profile.integrity, "not-established");
      }
      await assert.rejects(
        client.start("bad"),
        (e) => !JSON.stringify(e).includes("199"),
      );
    } finally {
      await client?.close();
      await host?.close();
    }
  },
);
