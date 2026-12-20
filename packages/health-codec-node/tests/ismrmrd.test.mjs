import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import {
  openIsmrmrdFile,
  connectIsmrmrd,
  ismrmrdFileDevice,
  ismrmrdTcpDevice,
} from "../src/ismrmrd.mjs";
import { ismrmrdValues } from "health-codec/clinical/ismrmrd";
import { createHealthApi } from "health-codec/api";
const { vectors } = JSON.parse(
  await readFile(
    new URL(
      "../../health-codec/tests/fixtures/ismrmrd-vectors.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
const wire = (v) => Buffer.from(v.wire, "base64"),
  first = (kind) =>
    vectors.find(
      (v) =>
        v.kind === kind &&
        v.little &&
        (kind !== "ndarray" || v.sizeTBytes === 8),
    ),
  session = () =>
    Buffer.concat(
      ["header", "acquisition", "image", "waveform", "ndarray", "close"].map(
        (kind) => wire(first(kind)),
      ),
    );
const rejects = (p, code) =>
  assert.rejects(p, (e) => e.code === code && !/[A-Z]:\\/.test(e.message));
async function files(t) {
  const dir = await mkdtemp(join(tmpdir(), "health-codec-ismrmrd-")),
    paths = [];
  t.after(async () => {
    for (const p of paths) await unlink(p).catch(() => {});
    await rmdir(dir);
  });
  return {
    dir,
    async put(name, data) {
      const path = join(dir, name);
      await writeFile(path, data);
      paths.push(path);
      return path;
    },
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
async function owned(t, promise) {
  const r = await promise;
  t.after(() => r.close());
  return r;
}
test("real file workers cover every message/image dtype in both endian/size_t profiles", async (t) => {
  const f = await files(t);
  for (const little of [true, false])
    for (const sizeTBytes of [4, 8]) {
      const chosen = vectors.filter(
          (v) =>
            v.little === little &&
            v.kind !== "close" &&
            (v.kind !== "ndarray" || v.sizeTBytes === sizeTBytes),
        ),
        close = vectors.find((v) => v.little === little && v.kind === "close"),
        path = await f.put(
          `profile-${little}-${sizeTBytes}.bin`,
          Buffer.concat([...chosen, close].map(wire)),
        ),
        r = await owned(
          t,
          openIsmrmrdFile({
            path,
            byteOrder: little ? "little" : "big",
            sizeTBytes,
            maxChunkBytes: 13,
          }),
        );
      let n = 0;
      for await (const m of r.messages) {
        if (m.kind === "close") break;
        const v = chosen[n++];
        assert.equal(m.kind, v.kind);
        if ("values" in v)
          assert.deepEqual(Array.from(ismrmrdValues(m).values), v.values);
        assert.equal(
          m.raw.buffer,
          m.kind === "image" ? m.data.buffer : m.raw.buffer,
        );
      }
      assert.equal(n, chosen.length);
      assert.equal(r.closed, true);
      await r.close();
    }
});
test("real TCP worker receives mixed fragmented native data and sends no commands", async (t) => {
  let received = 0;
  const peer = await server(t, (s) => {
    s.on("data", (b) => (received += b.length));
    const b = session();
    for (let i = 0; i < b.length; i += 7) s.write(b.subarray(i, i + 7));
  });
  const r = await owned(t, connectIsmrmrd({ ...peer, maxChunkBytes: 11 })),
    kinds = [];
  for await (const m of r.messages) kinds.push(m.kind);
  assert.deepEqual(kinds, [
    "header",
    "acquisition",
    "image",
    "waveform",
    "ndarray",
    "close",
  ]);
  assert.equal(received, 0);
  assert.equal(r.closed, true);
  assert.equal(r.stats().messages, 6);
  await r.close();
});
test("one outstanding next; close fences in-flight worker replies", async (t) => {
  const peer = await server(t, () => {}),
    r = await owned(t, connectIsmrmrd(peer)),
    p = r.messages.next(),
    guard = rejects(p, "closed");
  await rejects(r.messages.next(), "busy");
  await r.close();
  await guard;
  await r.close();
});
test("consumer pauses exclude deadlines and no reads are prefetched", async (t) => {
  const f = await files(t),
    path = await f.put("paused.bin", session()),
    r = await owned(
      t,
      openIsmrmrdFile({ path, timeoutMs: 300, maxChunkBytes: 2 }),
    );
  assert.equal(r.stats().receivedBytes, 0);
  await r.messages.next();
  const stats = r.stats();
  await delay(350);
  assert.equal(r.closed, false);
  assert.equal(r.stats().receivedBytes, stats.receivedBytes);
  assert.equal((await r.messages.next()).value.kind, "acquisition");
  await r.close();
});
test("complete-message deadline defeats a dribbling source and terminates its worker", async (t) => {
  let timer;
  const peer = await server(t, (s) => {
    s.write(Buffer.from([0xf0, 3]));
    timer = setInterval(() => s.write(Buffer.from([0])), 20);
    s.on("close", () => clearInterval(timer));
  });
  t.after(() => clearInterval(timer));
  const r = await owned(t, connectIsmrmrd({ ...peer, timeoutMs: 300 }));
  await rejects(r.messages.next(), "timeout");
  assert.equal(r.closed, true);
  await r.close();
});
test("abort before/during initialization and active/paused reads releases worker", async (t) => {
  const f = await files(t),
    path = await f.put("scan.bin", session()),
    pre = new AbortController();
  pre.abort();
  await rejects(openIsmrmrdFile({ path, signal: pre.signal }), "aborted");
  const init = new AbortController(),
    pending = openIsmrmrdFile({ path, signal: init.signal });
  init.abort();
  await rejects(pending, "aborted");
  const peer = await server(t, () => {}),
    a = new AbortController(),
    r = await owned(t, connectIsmrmrd({ ...peer, signal: a.signal })),
    read = r.messages.next(),
    guard = rejects(read, "aborted");
  a.abort();
  await guard;
  await r.close();
  const b = new AbortController(),
    paused = await owned(t, openIsmrmrdFile({ path, signal: b.signal }));
  b.abort();
  assert.equal(paused.closed, true);
  await paused.close();
});
test("unknown/HDF5 bytes,partial protocol,metadata and file ceilings fail with sanitized errors", async (t) => {
  const f = await files(t),
    path = await f.put("scan.bin", session());
  await rejects(openIsmrmrdFile({ path, maxFileBytes: 1 }), "bounds");
  await rejects(openIsmrmrdFile({ path: f.dir }), "bounds");
  await rejects(
    openIsmrmrdFile({ path: join(f.dir, "private-missing-name.bin") }),
    "io",
  );
  const hdf = await f.put(
      "container.mrd",
      Buffer.from([0x89, 72, 68, 70, 13, 10, 26, 10]),
    ),
    h = await owned(t, openIsmrmrdFile({ path: hdf }));
  await rejects(h.messages.next(), "message");
  const cut = await f.put("partial.bin", wire(first("image")).subarray(0, -1)),
    r = await owned(t, openIsmrmrdFile({ path: cut }));
  await rejects(r.messages.next(), "truncated");
  const b = await owned(t, openIsmrmrdFile({ path, maxMetadataBytes: 1 }));
  await rejects(b.messages.next(), "bounds");
});
test("TCP EOF needs CLOSE by default; explicit EOF mode accepts only clean message boundaries", async (t) => {
  const bytes = wire(first("text")),
    peer = await server(t, (s) => s.end(bytes)),
    r = await owned(t, connectIsmrmrd(peer));
  assert.equal((await r.messages.next()).value.kind, "text");
  await rejects(r.messages.next(), "truncated");
  const second = await server(t, (s) => s.end(bytes)),
    e = await owned(t, connectIsmrmrd({ ...second, allowEof: true }));
  assert.equal((await e.messages.next()).value.kind, "text");
  assert.equal((await e.messages.next()).done, true);
  await e.close();
});
test("common file and TCP handles deliver identical records and retain native .api", async (t) => {
  const f = await files(t),
    path = await f.put("common.bin", session()),
    peer = await server(t, (s) => s.write(session())),
    api = createHealthApi({
      file: ismrmrdFileDevice(),
      network: ismrmrdTcpDevice(),
    });
  t.after(() => api.close());
  for (const [id, input] of [
    ["file", { path }],
    ["network", peer],
  ]) {
    const scan = api.device(id);
    await scan.setup(input);
    const first = await scan.getImaging();
    assert.equal(first.status, "ok");
    assert.equal(first.data.imaging.kind, "header");
    assert.equal(first.raw, first.data.imaging);
    let n = 0;
    for await (const m of scan.stream("imaging")) {
      assert.equal(m.status, "ok");
      n++;
    }
    assert.equal(n, 5);
    assert.equal(scan.api.connection().stats().messages, 6);
    await scan.disconnect();
  }
});
test("setup options are explicit and initialization deadline cleans up", async (t) => {
  for (const input of [
    { path: "relative.bin" },
    { path: "C:/bad\0.bin" },
    { path: "C:/scan.bin", sizeTBytes: 16 },
    { path: "C:/scan.bin", byteOrder: "native" },
  ])
    await rejects(openIsmrmrdFile(input), "input");
  for (const input of [
    { host: "scanner.local", port: 9002 },
    { host: "127.0.0.1", port: 0 },
  ])
    await rejects(connectIsmrmrd(input), "input");
  const f = await files(t),
    path = await f.put("deadline.bin", session());
  await rejects(openIsmrmrdFile({ path, timeoutMs: 1 }), "timeout");
});
test("owned worker close completes and the remote socket actually disconnects", async (t) => {
  let disconnected;
  const gone = new Promise((resolve) => (disconnected = resolve)),
    peer = await server(t, (s) => s.once("close", disconnected)),
    r = await owned(t, connectIsmrmrd(peer));
  await r.close();
  await Promise.race([
    gone,
    delay(2000).then(() => {
      throw Error("Remote socket still open after worker close");
    }),
  ]);
  assert.equal(r.closed, true);
});
