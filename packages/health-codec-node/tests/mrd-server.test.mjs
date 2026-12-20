import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  startHealthDemoServer,
  startHealthDemoWorker,
} from "../src/server.mjs";
import {
  connectHealthServer,
  healthSocketTransport,
} from "health-codec/api/remote";
for (const [name, start] of [
  ["http", startHealthDemoServer],
  ["worker-http", startHealthDemoWorker],
  ["socket", startHealthDemoServer],
])
  test(`MRD ${name}: native file workers,metadata Maps,bigints and typed arrays survive the common server workflow`, async (t) => {
    const directory = await mkdtemp(join(tmpdir(), "health-codec-mrd-server-")),
      path = join(directory, "capture.mrd");
    t.after(async () => {
      await unlink(path);
      await rmdir(directory);
    });
    const { vectors } = JSON.parse(
      await readFile(
        new URL(
          "../../health-codec/tests/fixtures/mrd-vectors.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );
    await writeFile(
      path,
      Buffer.from(
        vectors.find((v) => v.name === "all22" && v.format === "binary").raw,
        "base64",
      ),
    );
    const moduleUrl = new URL("./mrd-server-fixture.mjs", import.meta.url);
    moduleUrl.searchParams.set("path", path);
    const host = await start({
      moduleUrl,
      ownerId: "fixture-owner",
      deviceIds: ["mrd"],
      allowedOrigins: [],
      sockets: name === "socket",
    });
    let client;
    try {
      client = await connectHealthServer(
        name === "socket"
          ? healthSocketTransport(
              host.url.replace("http:", "ws:") + "/socket",
              { token: host.token },
            )
          : host.url,
        { token: host.token },
      );
      const scan = await client.start("mrd");
      let image;
      for await (const row of scan.stream("imaging")) {
        assert.equal(row.status, "ok");
        assert.strictEqual(row.data.imaging, row.raw);
        const record = row.data.imaging;
        if (record.kind === "data" && record.data.kind === "imageUint16") {
          image = record.data.value;
          break;
        }
      }
      assert.ok(image);
      assert.ok(image.meta instanceof Map);
      assert.equal(image.meta.get("custom")[1].value, 9007199254740993n);
      assert.ok(image.data.data instanceof Uint16Array);
      assert.deepEqual(image.data.shape, [1n, 1n, 1n, 3n]);
      assert.equal(image.head.flags, (1n << 63n) | 1n);
    } finally {
      await client?.close();
      await host.close();
    }
  });
