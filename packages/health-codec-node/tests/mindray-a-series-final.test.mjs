import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:net";
import {
  mindrayAseriesConnection,
  connectMindrayAseries,
  mindrayAseriesDevice,
} from "../src/mindray-a-series.mjs";
import { createHealthApi } from "health-codec/api";
const codec = { profile: "a-series-dsp-03.03.00" },
  tick = () => new Promise((r) => setTimeout(r, 0));
function native(options = {}) {
  let closed = false;
  const receipt = { forced: false };
  return {
    receipt,
    get closed() {
      return closed;
    },
    set closed(v) {
      closed = v;
    },
    messages: {
      async next() {
        return { done: true };
      },
      async return() {
        return { done: true };
      },
      ...options.messages,
    },
    async close() {
      closed = true;
      return receipt;
    },
    ...options,
  };
}
test("successful socket close cannot conceal a nonsettling cursor return;late completion cannot revise receipt", async () => {
  let finish;
  const transport = native({
      messages: {
        async next() {
          return { done: true };
        },
        return: () => new Promise((r) => (finish = r)),
      },
    }),
    c = mindrayAseriesConnection(transport, codec, { closeTimeoutMs: 10 }),
    receipt = await c.close();
  assert.equal(receipt.forced, true);
  assert.equal(receipt.transportClosed, true);
  assert.equal(receipt.cursorSettled, false);
  assert.equal(receipt.native, transport.receipt);
  finish({ done: true });
  await tick();
  assert.equal(await c.close(), receipt);
  assert.equal(c.api.lastCloseResult.cursorSettled, false);
  assert.throws(
    () => mindrayAseriesConnection(transport, codec),
    (e) => e.code === "input",
  );
});
test("a hanging native close is bounded and its late receipt never changes the forced snapshot", async () => {
  let finish;
  const transport = native({ close: () => new Promise((r) => (finish = r)) }),
    c = mindrayAseriesConnection(transport, codec, { closeTimeoutMs: 10 }),
    receipt = await c.close();
  assert.equal(receipt.forced, true);
  assert.equal(receipt.native, undefined);
  assert.equal(receipt.transportClosed, false);
  transport.closed = true;
  finish({ forced: false });
  await tick();
  assert.equal(c.api.lastCloseResult, receipt);
  assert.equal(receipt.native, undefined);
});
test("closing an uncooperative pending native read returns both wrapper operations within the close bound", async () => {
  let entered, settle;
  const inside = new Promise((r) => (entered = r)),
    transport = native({
      messages: {
        next() {
          entered();
          return new Promise((r) => (settle = r));
        },
        async return() {
          return { done: true };
        },
      },
    }),
    c = mindrayAseriesConnection(transport, codec, { closeTimeoutMs: 10 }),
    read = c.read();
  await inside;
  const closed = c.close();
  await assert.rejects(read, (e) => e.code === "closed");
  const receipt = await closed;
  assert.equal(receipt.forced, true);
  assert.equal(receipt.readSettled, false);
  assert.equal(receipt.cursorSettled, true);
  settle({ done: true });
  await tick();
  assert.equal(c.api.lastCloseResult.readSettled, false);
});
test("cleanup classification never invokes a native receipt accessor", async () => {
  let getters = 0;
  const receipt = Object.defineProperty({}, "forced", {
      get() {
        getters++;
        return false;
      },
    }),
    transport = native();
  transport.close = async () => {
    transport.closed = true;
    return receipt;
  };
  const c = mindrayAseriesConnection(transport, codec, { closeTimeoutMs: 10 }),
    result = await c.close();
  assert.equal(result.forced, true);
  assert.equal(result.native, receipt);
  assert.equal(getters, 0);
});
test("outer options and lifecycle controls are inert and fail before acquisition", async () => {
  let getters = 0;
  await assert.rejects(
    connectMindrayAseries({
      get codec() {
        getters++;
        return codec;
      },
    }),
    (e) => e.code === "input",
  );
  assert.equal(getters, 0);
  assert.throws(
    () =>
      mindrayAseriesConnection(native(), codec, {
        get closeTimeoutMs() {
          getters++;
          return 1;
        },
      }),
    (e) => e.code === "input",
  );
  assert.equal(getters, 0);
  for (const closeTimeoutMs of [0, 30001, NaN])
    assert.throws(
      () => mindrayAseriesConnection(native(), codec, { closeTimeoutMs }),
      (e) => e.code === "input",
    );
});
async function server(t) {
  const sockets = new Set(),
    s = createServer((socket) => {
      sockets.add(socket);
      socket.on("error", () => {});
      socket.once("close", () => sockets.delete(socket));
    });
  await new Promise((r) => s.listen(0, "127.0.0.1", r));
  t.after(async () => {
    for (const socket of sockets) socket.destroy();
    await new Promise((r) => s.close(r));
  });
  return { security: "plain", host: "127.0.0.1", port: s.address().port };
}
test("either configured signal closes an idle native feed without requiring another read", async (t) => {
  const endpoint = await server(t);
  for (const field of ["signal", "codec"]) {
    const abort = new AbortController(),
      c = await connectMindrayAseries({
        endpoint,
        codec: field === "codec" ? { ...codec, signal: abort.signal } : codec,
        ...(field === "signal" ? { signal: abort.signal } : {}),
        closeTimeoutMs: 100,
      });
    abort.abort();
    assert.equal(c.closed, true);
    const result = await c.close();
    assert.equal(result.forced, false);
    assert.equal(result.native.forced, false);
    assert.equal(result.nativeAcquisitionStopped, false);
  }
});
test("common setup preserves the caller lifecycle signal instead of replacing it", async (t) => {
  const endpoint = await server(t),
    abort = new AbortController(),
    feed = await createHealthApi({ feed: mindrayAseriesDevice() }).start(
      "feed",
      { endpoint, codec, signal: abort.signal, closeTimeoutMs: 100 },
    ),
    c = feed.api.connection();
  abort.abort();
  assert.equal(c.closed, true);
  const result = await c.close();
  await feed.disconnect();
  assert.equal(feed.api.lastCloseResult, result);
});
