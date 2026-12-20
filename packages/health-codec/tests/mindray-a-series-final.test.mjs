import { test } from "node:test";
import assert from "node:assert/strict";
import {
  openMindrayAseriesSerialFeed,
  encodeMindrayAseriesSerial,
} from "../dist/clinical/mindray-a-series.js";
const profile = "a-series-dsp-03.03.00";
test(
  "65537 demand-driven serial records retain ordering,host-clock reversals and bounded retained storage",
  { timeout: 30000 },
  async () => {
    const count = 65537,
      perChunk = 31;
    let generated = 0,
      reads = 0,
      closed = false,
      writes = 0,
      peakCapacity = 0;
    const port = {
      ready: Promise.resolve(),
      get closed() {
        return closed;
      },
      async read() {
        reads++;
        const frames = [];
        for (let n = 0; n < perChunk && generated < count; n++, generated++)
          frames.push(
            encodeMindrayAseriesSerial(
              new TextEncoder().encode("N=" + generated + "\r"),
              { profile },
            ).raw,
          );
        if (!frames.length) throw Error("Unexpected extra read");
        const bytes = new Uint8Array(frames.reduce((n, f) => n + f.length, 0));
        let offset = 0;
        for (const f of frames) {
          bytes.set(f, offset);
          offset += f.length;
        }
        return { bytes, receivedTimeMs: 100000 - reads };
      },
      async close() {
        closed = true;
        return { forced: false };
      },
      async write() {
        writes++;
      },
    };
    const c = await openMindrayAseriesSerialFeed({
      profile,
      mode: "passive-authorized-serial",
      source: {
        targetUserId: "synthetic-owner",
        connectionId: "long-window",
        deviceId: "anesthesia",
        transport: "serial",
      },
      openPort: () => port,
      maxMessageBytes: 128,
      maxChunkBytes: 1024,
      timeoutMs: 1000,
    });
    const text = new TextDecoder();
    for (let i = 0; i < count; i++) {
      const r = await c.read();
      assert.equal(text.decode(r.report.frame.payload), "N=" + i + "\r");
      assert.equal(r.native.receivedPacketIndex, i);
      assert.equal(r.native.receivedTimeMs, 100000 - reads);
      peakCapacity = Math.max(peakCapacity, c.stats().capacityBytes);
      if (i % 4096 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    assert.equal(reads, Math.ceil(count / perChunk));
    assert.ok(peakCapacity <= 132);
    assert.equal(writes, 0);
    const receipt = await c.close();
    assert.equal(receipt.forced, false);
    assert.equal(receipt.partialBytes, 0);
    assert.equal(c.stats().capacityBytes, 0);
  },
);
