import test from "node:test";
import assert from "node:assert/strict";
import { connectDatagramFeed } from "../dist/local/datagrams.js";
import { IntellivueError } from "../dist/clinical/intellivue.js";
const source = {
  targetUserId: "owner",
  deviceId: "test",
  connectionId: "test",
  transport: "test",
};
test("read-only grant rejects writes without invoking or closing its native writer", async () => {
  let writes = 0,
    closed = false;
  const port = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    read: async () => ({ bytes: Uint8Array.of(1), receivedTimeMs: 0 }),
    write: async () => {
      writes++;
    },
    close: async () => {
      closed = true;
      return { forced: false };
    },
  };
  const f = await connectDatagramFeed(
    { source, openDatagrams: () => port },
    IntellivueError,
    (d) => ({ batch: d, packetCount: 1 }),
  );
  await assert.rejects(f.write(Uint8Array.of(1)), (e) => e.code === "input");
  assert.equal(writes, 0);
  assert.equal(f.closed, false);
  await f.close();
});
test("one read and one write coexist;second reader/writer are bounded busy,bytes snapshotted", async () => {
  let closed = false,
    finishRead,
    finishWrite,
    written;
  const port = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    read: () =>
      new Promise((resolve) => {
        finishRead = resolve;
      }),
    write: (bytes) =>
      new Promise((resolve) => {
        written = bytes;
        finishWrite = resolve;
      }),
    close: async () => {
      closed = true;
      return { forced: false };
    },
  };
  const f = await connectDatagramFeed(
    { source, allowWrites: true, openDatagrams: () => port },
    IntellivueError,
    (d) => ({ batch: d, packetCount: 1 }),
  );
  const read = f.read(),
    bytes = Uint8Array.of(4, 5),
    write = f.write(bytes);
  bytes.fill(0);
  await new Promise((resolve) => setImmediate(resolve));
  await assert.rejects(f.read(), (e) => e.code === "busy");
  await assert.rejects(f.write(Uint8Array.of(1)), (e) => e.code === "busy");
  assert.deepEqual(written, Uint8Array.of(4, 5));
  finishWrite();
  await write;
  finishRead({ bytes: Uint8Array.of(9), receivedTimeMs: 0 });
  assert.equal((await read).bytes[0], 9);
  assert.equal((await f.close()).forced, false);
});
