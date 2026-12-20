import test from "node:test";
import assert from "node:assert/strict";
import { openSerialBytePort } from "../dist/local/serial-port.js";
function native(input = Buffer.from([1, 2, 3])) {
  const state = {
    readable: null,
    writable: null,
    opened: undefined,
    written: [],
    opens: 0,
    async open(o) {
      this.opens++;
      this.opened = o;
      this.readable = new ReadableStream({
        start(c) {
          c.enqueue(input);
        },
      });
      this.writable = new WritableStream({
        write: (b) => {
          this.written.push(Uint8Array.from(b));
        },
      });
    },
    async close() {
      this.readable = null;
      this.writable = null;
    },
  };
  return state;
}
test("explicit7/8-bit,1/2-stop,parity/flow settings reach native opening with the original8N1 defaults", async () => {
  for (const extra of [
    {},
    { dataBits: 8, stopBits: 2 },
    { dataBits: 7, stopBits: 1, parity: "even", flowControl: "hardware" },
    { dataBits: 7, stopBits: 2, parity: "odd" },
  ]) {
    const n = native(),
      p = openSerialBytePort(n, { baudRate: 9600, ...extra });
    await p.ready;
    assert.deepEqual(n.opened, {
      baudRate: 9600,
      dataBits: 8,
      stopBits: 1,
      parity: "none",
      flowControl: "none",
      ...extra,
    });
    assert.equal((await p.close()).forced, false);
  }
});
test("invalid explicit UART fields fail before acquiring or opening a native port", () => {
  for (const extra of [
    { dataBits: 6 },
    { dataBits: null },
    { stopBits: 0 },
    { stopBits: 1.5 },
    { parity: "mark" },
    { flowControl: true },
  ]) {
    const n = native();
    assert.throws(
      () => openSerialBytePort(n, { baudRate: 9600, ...extra }),
      (e) => e.code === "input",
    );
    assert.equal(n.opens, 0);
  }
});
test("native settings and Buffer reads/writes are snapshots across the asynchronous transport boundary", async () => {
  const input = Buffer.from([1, 2, 3]),
    n = native(input),
    o = { baudRate: 9600, stopBits: 2 },
    p = openSerialBytePort(n, o);
  o.stopBits = 1;
  await p.ready;
  assert.equal(n.opened.stopBits, 2);
  const received = await p.read();
  input.fill(0);
  assert.deepEqual([...received.bytes], [1, 2, 3]);
  const send = Buffer.from([4, 5, 6]),
    pending = p.write(send);
  send.fill(0);
  await pending;
  assert.deepEqual([...n.written[0]], [4, 5, 6]);
  await p.close();
});
