import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Moxy owned browser-worker acquisition",
  proof: async () => {
    const { moxyDevice } = await import("/core/local/moxy.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      { openSerialBytePort } = await import("/core/local/serial-port.js");
    const bytes = Uint8Array.of(
      33,
      49,
      65,
      64,
      66,
      64,
      67,
      64,
      68,
      64,
      69,
      72,
      67,
      79,
      78,
      75,
      67,
      74,
      13,
      10,
    );
    let reads = 0,
      writes = 0,
      nativeOpens = 0;
    const native = {
      readable: null,
      writable: null,
      async open() {
        nativeOpens++;
        let offset = 0;
        this.readable = new ReadableStream(
          {
            pull(c) {
              reads++;
              c.enqueue(bytes.slice(offset, offset + 5));
              offset = (offset + 5) % 20;
            },
          },
          { highWaterMark: 0 },
        );
        this.writable = new WritableStream({
          write() {
            writes++;
          },
        });
      },
      async close() {
        this.readable = this.writable = null;
      },
    };
    const d = createHealthApi({
      m: moxyDevice(1, {
        source: {
          targetUserId: "browser-fixture",
          connectionId: "worker",
          deviceId: "explicit-converter",
          transport: "serial",
        },
        openPort: (signal) =>
          openSerialBytePort(native, { baudRate: 115200, signal }),
      }),
    }).device("m");
    const beforeStart = { opens: nativeOpens, reads };
    await d.start({});
    const beforeGet = reads;
    const stream = d.stream("nirs");
    let frames = 0,
      last;
    for (let i = 0; i < 4096; i++) {
      const r = await stream.next();
      if (r.value.status !== "ok") throw Error("reading failed");
      last = r.value;
      frames++;
    }
    await stream.return();
    const idleReads = reads;
    await new Promise((r) => setTimeout(r, 20));
    if (reads !== idleReads) throw Error("background polling");
    const counters = d.api.stats();
    await d.disconnect();
    return {
      frames,
      thb: last.data.nirs.thb.raw,
      smo2: last.data.nirs.smo2.raw,
      rawTyped: last.raw.packet.raw instanceof Uint8Array,
      beforeStart,
      beforeGet,
      nativeOpens,
      reads,
      writes,
      ignored: counters.ignored,
      forced: d.api.lastCloseResult.forced,
      hostClosed: native.readable === null,
      physicalHardware: false,
      backendDownloads: 0,
    };
  },
  validate: (r) => {
    assert.equal(r.frames, 4096);
    assert.equal(r.thb, 901);
    assert.equal(r.smo2, 654);
    assert.equal(r.rawTyped, true);
    assert.deepEqual(r.beforeStart, { opens: 0, reads: 0 });
    assert.equal(r.beforeGet, 0);
    assert.equal(r.nativeOpens, 1);
    assert.equal(r.reads, 16384);
    assert.equal(r.writes, 0);
    assert.equal(r.forced, false);
    assert.equal(r.hostClosed, true);
  },
});
