import test from "node:test";
import assert from "node:assert/strict";
import {
  labChartSourceDevice,
  labChartEvents,
  validateLabChartMapping,
  LabChartError,
} from "../dist/local/powerlab.js";
import { createHealthApi } from "../dist/api/index.js";
import { Connection, reading, events } from "./fixtures/powerlab.mjs";
const make = (
  mapping = { ppg: [{ channelNumber: 1, label: "finger", unit: "host-unit" }] },
  options = {},
) => {
  const c = new Connection(),
    b = createHealthApi({
      b: labChartSourceDevice(mapping, { connect: () => c, ...options }),
    }).device("b");
  return { c, b };
};
test("common waveform keeps native tick request separate from native return order and source clocks", async () => {
  const { c, b } = make();
  try {
    await b.start({});
    assert.equal(c.calls, 0);
    const r = await b.getPpg();
    assert.equal(r.status, "ok");
    assert.equal(r.data.ppg.channels[0].values.length, 3);
    assert.equal(r.data.ppg.requestedTickRange.tickCount, 4);
    assert.equal(r.data.ppg.valueGrid, "native-COM-return-order");
    assert.equal(r.data.ppg.acquisitionTime, "not-provided");
    assert.equal(r.data.ppg.secondsPerTick, 0.001);
    assert(r.data.ppg.done);
    assert.equal(r.raw.channels.length, 2);
    assert.strictEqual(r.data.ppg.channels[0].values, r.raw.channels[0].values);
    assert(Object.is(r.raw.channels[0].raw.result[0], -0));
    assert(Number.isNaN(r.data.ppg.channels[0].values[1]));
    assert.equal(r.data.ppg.channels[0].values[2], Infinity);
    assert.equal(r.raw.documentBefore.FullName, "C:\\fixture\\capture.adicht");
    assert.deepEqual(await b.api.connection().customNativeLog(), {
      retained: true,
    });
  } finally {
    await b.disconnect();
    assert(c.closed);
  }
});
test("explicit optional callbacks add common events;only a native comment tick becomes a canonical clock", async () => {
  const { b } = make(undefined, { events: true });
  try {
    await b.start({});
    const r = await b.getEvents();
    assert.equal(r.status, "ok");
    assert.equal(r.raw.events.length, 3);
    assert.equal(r.data.events.data.events.length, 1);
    assert.equal(r.data.events.data.events[0].clock.kind, "device");
    assert.equal(r.data.events.data.events[0].clock.value, 3);
    assert.equal(r.data.events.data.events[0].channel, -1);
    assert.equal(r.data.events.data.events[0].code.value, "OnCommentAdded");
    assert.equal(r.raw.events[1].args[0], "native note");
  } finally {
    await b.disconnect();
  }
});
test("default capabilities advertise only host mapped metrics and native source methods remain canonical", async () => {
  const { b } = make();
  await b.start({});
  assert.deepEqual(b.capabilities().read, ["ppg"]);
  assert.equal(b.specific, undefined);
  assert.equal((await b.getEvents()).status, "unsupported");
  await b.disconnect();
});
test("mapping is snapshotted and rejects invalid indices,duplicates,unknown metrics and empty layouts", async () => {
  for (const m of [
    {},
    { sleep: [{ channelNumber: 1 }] },
    { ppg: [] },
    { ppg: [{ channelNumber: 0 }] },
    { ppg: [{ channelNumber: 1 }, { channelNumber: 1 }] },
    { ppg: [{ channelNumber: 1, unit: "\0" }] },
  ])
    assert.throws(
      () => validateLabChartMapping(m),
      (e) => e.code === "input",
    );
  const m = { ppg: [{ channelNumber: 1, label: "original" }] },
    { b } = make(m);
  m.ppg[0].channelNumber = 2;
  await b.start({});
  assert.equal((await b.getPpg()).data.ppg.channels[0].label, "original");
  await b.disconnect();
});
test("missing mapped channels and wrong native array types fail the owned session", async () => {
  for (const mutate of [
    (r) => (r.channels = []),
    (r) => (r.channels[0].values = new Float32Array([1])),
  ]) {
    const { b, c } = make();
    c.read = async () => {
      const r = reading();
      mutate(r);
      return r;
    };
    await b.start({});
    assert.notEqual((await b.getPpg()).status, "ok");
    await b.disconnect();
    assert(c.closed);
  }
});
test("clockless or malformed comment callbacks stay raw and never acquire fabricated receipt clocks", () => {
  const r = events();
  r.events.push(
    { name: "OnCommentAdded", sequence: 4, args: ["unknown"] },
    { name: "OnCommentAdded", sequence: 5, args: ["bad", 0, 0, NaN] },
  );
  assert.equal(labChartEvents(r).length, 1);
  assert.equal(r.events.length, 5);
});
test("a native connection cannot be borrowed or reopened by a second handle", async () => {
  const c = new Connection(),
    one = createHealthApi({
      b: labChartSourceDevice(
        { ppg: [{ channelNumber: 1 }] },
        { connect: () => c },
      ),
    }).device("b"),
    two = createHealthApi({
      b: labChartSourceDevice(
        { ppg: [{ channelNumber: 1 }] },
        { connect: () => c },
      ),
    }).device("b");
  await one.start({});
  await assert.rejects(two.start({}));
  assert(!c.closed);
  await one.disconnect();
  await assert.rejects(one.start({}));
});
test("finite native cursor end retains its closed common code and releases ownership", async () => {
  const { b, c } = make();
  c.read = async () => {
    throw new LabChartError("closed");
  };
  await b.start({});
  const result = await b.getPpg();
  assert.equal(result.status, "source-error");
  assert.equal(result.code, "closed");
  await b.disconnect();
  assert(c.closed);
});
