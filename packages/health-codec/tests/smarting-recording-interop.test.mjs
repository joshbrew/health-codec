/** Standard-format interoperability only;these fixtures are not vendor recordings or an asserted vendor status-bit schema. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHealthApi } from "../dist/api/index.js";
import { openEdf } from "../dist/files/edf.js";
import { edfDevice } from "../dist/files/edf-device.js";
import { readXdf } from "../dist/files/xdf.js";
const fixture = (name) =>
  new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
test("existing canonical BDF common reader preserves signed24 words,unequal rates,original header and finite EOF", async () => {
  const input = fixture("reference.bdf"),
    file = await openEdf(input),
    source = {
      targetUserId: "owner",
      connectionId: "recording",
      deviceId: "board",
      transport: "file",
    };
  let closes = 0;
  const board = createHealthApi({
    board: edfDevice(
      { eeg: [{ signalIndex: 0, label: file.header.signals[0].label }] },
      {
        source,
        format: "bdf",
        physical: false,
        open: () => ({
          input,
          close: async () => {
            closes++;
          },
        }),
      },
    ),
  }).device("board");
  await board.start({});
  const results = [];
  for await (const r of board.stream("eeg")) {
    assert.equal(r.status, "ok");
    results.push(r);
  }
  assert.equal(results.length, 2);
  assert.equal(results[0].raw.header.format, "bdf");
  assert.deepEqual(
    Array.from(results[0].raw.record.signals[0].digital),
    [-8388608, -1, 0, 8388607],
  );
  assert.equal(results[0].raw.record.signals[0].physical, undefined);
  assert.deepEqual(
    results[0].raw.header.signals.map((s) => s.sampleRateHz),
    [4, 1],
  );
  assert.equal(results[1].raw.done, true);
  await board.disconnect();
  assert.equal(closes, 1);
});
test("existing XDF canonical reader retains heterogeneous native formats,opaque marker strings,missing timestamps and independent clock observations", async () => {
  const events = [];
  for await (const event of readXdf(fixture("reference.xdf"), {
    requireFooters: true,
  }))
    events.push(event);
  const string = events.find(
    (e) => e.kind === "samples" && e.format === "string",
  );
  assert.ok(string);
  assert.ok(Array.isArray(string.values));
  assert.ok(
    events.some(
      (e) =>
        e.kind === "samples" &&
        e.format === "int64" &&
        e.values instanceof BigInt64Array,
    ),
  );
  assert.ok(events.some((e) => e.kind === "clock-offset"));
  assert.ok(
    events.some(
      (e) =>
        e.kind === "samples" &&
        e.timestampPresent.includes(0) &&
        e.timestamps.some(Number.isNaN),
    ),
  );
  assert.equal(events.at(-1).kind, "end");
  assert.equal(events.at(-1).complete, true);
  assert.ok(events.every((e) => !("correctedTimestamps" in e)));
});
