import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import {
  openMrdFile,
  connectMrd,
  mrdFileDevice,
  mrdTcpDevice,
} from "../src/mrd.mjs";
import { MrdError } from "health-codec/clinical/mrd";
import { createHealthApi } from "health-codec/api";
const { vectors, streamTags } = JSON.parse(
  await readFile(
    new URL(
      "../../health-codec/tests/fixtures/mrd-vectors.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const get = (name = "all22", format = "binary") =>
    vectors.find((v) => v.name === name && v.format === format),
  raw = (v) => Buffer.from(v.raw, "base64");
const rejects = (p, code) =>
  assert.rejects(
    p,
    (e) =>
      e instanceof MrdError && e.code === code && e.message === `MRD ${code}`,
  );
async function files(t) {
  const directory = await mkdtemp(join(tmpdir(), "health-codec-mrd-"));
  t.after(async () => {
    for (const name of await import("node:fs/promises").then((m) =>
      m.readdir(directory),
    ))
      await unlink(join(directory, name));
    await rmdir(directory);
  });
  return async (name, data) => {
    const path = join(directory, name);
    await writeFile(path, data);
    return path;
  };
}
async function server(t, handler) {
  const sockets = new Set(),
    srv = createServer((s) => {
      sockets.add(s);
      s.on("error", () => {});
      s.on("close", () => sockets.delete(s));
      handler(s);
    });
  await new Promise((resolve, reject) => {
    srv.once("error", reject);
    srv.listen(0, "127.0.0.1", resolve);
  });
  t.after(async () => {
    for (const s of sockets) s.destroy();
    await new Promise((resolve) => srv.close(resolve));
  });
  return { host: "127.0.0.1", port: srv.address().port };
}
async function owned(t, p) {
  const r = await p;
  t.after(() => r.close());
  return r;
}
test("owned file workers accept all9 independent protocol fixtures and transfer every typed array/Map/raw byte", async (t) => {
  const put = await files(t);
  for (const v of vectors) {
    const path = await put(v.name + "-" + v.format, raw(v)),
      r = await owned(
        t,
        openMrdFile({
          path,
          format: v.format,
          protocol: v.protocol,
          maxChunkBytes: 19,
        }),
      ),
      out = [];
    for await (const row of r.messages) out.push(row);
    assert.equal(r.closed, true);
    assert.deepEqual(Buffer.concat(out.map((x) => Buffer.from(x.raw))), raw(v));
    if (v.name === "all22") {
      const data = out.filter((x) => x.kind === "data");
      assert.deepEqual(
        data.map((x) => x.data.kind),
        streamTags,
      );
      assert.ok(data[9].data.value.data.data instanceof Float32Array);
      assert.equal(
        data[3].data.value.meta.get("custom")[1].value,
        9007199254740993n,
      );
      assert.equal(data[2].data.value.timeStampNs, 18446744073709551615n);
    }
  }
});
test("plain TCP binary and NDJSON receivers are read-only and preserve ordered records", async (t) => {
  for (const format of ["binary", "ndjson"]) {
    let received = 0;
    const data = raw(get("iterator", format)),
      peer = await server(t, (s) => {
        s.on("data", (b) => (received += b.length));
        s.end(data);
      }),
      r = await owned(t, connectMrd({ ...peer, format }));
    const kinds = [];
    for await (const row of r.messages) kinds.push(row.kind);
    assert.deepEqual(kinds, ["schema", "header", "data", "end"]);
    assert.equal(received, 0);
  }
});
test("one pending next,whole-record deadline and consumer pauses remain distinct", async (t) => {
  const bytes = raw(get("empty")),
    peer = await server(t, (s) => s.write(bytes.subarray(0, bytes.length - 1))),
    r = await owned(
      t,
      connectMrd({ ...peer, format: "binary", timeoutMs: 200 }),
    );
  assert.equal((await r.messages.next()).value.kind, "schema");
  await delay(250);
  assert.equal(r.closed, false);
  assert.equal((await r.messages.next()).value.kind, "header");
  const pending = r.messages.next();
  await rejects(r.messages.next(), "busy");
  await rejects(pending, "timeout");
  assert.equal(r.closed, true);
});
test("slow TCP data cannot extend the complete-record deadline", async (t) => {
  const bytes = raw(get("iterator")),
    peer = await server(t, (s) => {
      const timer = setInterval(() => s.write(bytes.subarray(0, 1)), 20);
      s.once("close", () => clearInterval(timer));
    }),
    r = await owned(
      t,
      connectMrd({ ...peer, format: "binary", timeoutMs: 130 }),
    );
  await rejects(r.messages.next(), "timeout");
  assert.equal(r.closed, true);
});
test("abort and explicit close reject pending work and actually release the socket", async (t) => {
  let gone;
  const disconnected = new Promise((resolve) => (gone = resolve)),
    peer = await server(t, (s) => s.once("close", gone)),
    controller = new AbortController(),
    r = await owned(
      t,
      connectMrd({ ...peer, format: "ndjson", signal: controller.signal }),
    );
  const pending = r.messages.next();
  controller.abort();
  await rejects(pending, "aborted");
  await Promise.race([
    disconnected,
    delay(2000).then(() => {
      throw Error("owned socket leaked");
    }),
  ]);
  const peer2 = await server(t, () => {}),
    second = await owned(t, connectMrd({ ...peer2, format: "binary" })),
    next = rejects(second.messages.next(), "closed");
  await second.close();
  await next;
});
test("common file/TCP setup,getImaging,finite streams and native .api agree", async (t) => {
  const put = await files(t),
    path = await put("common.mrd", raw(get("iterator"))),
    peer = await server(t, (s) => s.end(raw(get("iterator"))));
  const api = createHealthApi({ file: mrdFileDevice(), tcp: mrdTcpDevice() });
  t.after(() => api.close());
  for (const [id, input] of [
    ["file", { path, format: "binary" }],
    ["tcp", { ...peer, format: "binary" }],
  ]) {
    const scan = api.device(id);
    await scan.setup(input);
    assert.equal((await scan.getImaging()).data.imaging.kind, "schema");
    const kinds = [];
    for await (const r of scan.stream("imaging"))
      kinds.push(r.data.imaging.kind);
    assert.deepEqual(kinds, ["header", "data", "end"]);
    assert.equal(scan.api.connection().stats().records, 4);
  }
});
test("worker file/schema/record limits and malformed inputs preserve fixed public error identity", async (t) => {
  const put = await files(t),
    path = await put("large.mrd", raw(get("all22")));
  await rejects(
    openMrdFile({ path, format: "binary", maxFileBytes: 1 }),
    "bounds",
  );
  const r = await owned(
    t,
    openMrdFile({ path, format: "binary", maxSchemaBytes: 20 }),
  );
  await rejects(r.messages.next(), "bounds");
  const partial = await put("partial", raw(get("empty")).subarray(0, 5)),
    bad = await owned(t, openMrdFile({ path: partial, format: "binary" }));
  await rejects(bad.messages.next(), "truncated");
  const decoded = await owned(
    t,
    openMrdFile({ path, format: "binary", maxDecodedBytes: 32 }),
  );
  await decoded.messages.next();
  await rejects(decoded.messages.next(), "bounds");
});
test("setup validates format/protocol/address/budgets and initialization deadlines", async (t) => {
  for (const input of [
    { path: "relative", format: "binary" },
    { path: "C:/bad\0", format: "ndjson" },
    { path: "C:/data", format: "auto" },
    { path: "C:/data" },
    { path: "C:/data", format: "binary", protocol: "legacy" },
    { path: "C:/data", format: "binary", maxValues: 0 },
  ])
    await rejects(openMrdFile(input), "input");
  for (const input of [
    { host: "scanner.local", port: 1, format: "binary" },
    { host: "127.0.0.1", port: 0, format: "binary" },
  ])
    await rejects(connectMrd(input), "input");
  const put = await files(t),
    path = await put("deadline", raw(get("empty")));
  await rejects(
    openMrdFile({ path, format: "binary", timeoutMs: 1 }),
    "timeout",
  );
});
