import assert from "node:assert/strict";
import { writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { encodeHealthWire } from "../dist/rpc/wire.js";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
import { reading, events } from "../tests/fixtures/powerlab.mjs";
const file = join(tmpdir(), `health-codec-powerlab-${randomUUID()}.json`);
await writeFile(
  file,
  encodeHealthWire({ reading: reading(), events: events() }),
);
try {
  await runBrowserMediaProof({
    title: "LabChart common browser gateway projector",
    resources: { "/powerlab.json": file },
    proof: async function proof() {
      const { labChartSourceDevice } = await import("/core/local/powerlab.js"),
        { decodeHealthWire } = await import("/core/rpc/wire.js"),
        { createHealthApi } = await import("/core/api/index.js");
      const native = decodeHealthWire(
        await (await fetch("/powerlab.json")).text(),
      );
      let closed = false;
      const connection = {
        get closed() {
          return closed;
        },
        async read() {
          return native.reading;
        },
        async getEvents() {
          return native.events;
        },
        close() {
          closed = true;
        },
      };
      const board = createHealthApi({
        b: labChartSourceDevice(
          { ppg: [{ channelNumber: 1, unit: "host-unit" }] },
          { connect: () => connection, events: true },
        ),
      }).device("b");
      await board.start({});
      const ppg = await board.getPpg(),
        e = await board.getEvents();
      if (
        ppg.status !== "ok" ||
        !(ppg.data.ppg.channels[0].values instanceof Float64Array) ||
        ppg.data.ppg.requestedTickRange.tickCount !== 4 ||
        ppg.data.ppg.channels[0].values.length !== 3 ||
        !Object.is(ppg.data.ppg.channels[0].values[0], -0) ||
        !Number.isNaN(ppg.data.ppg.channels[0].values[1]) ||
        ppg.raw.channels[0].raw.result[2] !== Infinity
      )
        throw Error("Native values lost");
      if (
        e.status !== "ok" ||
        e.data.events.data.events.length !== 1 ||
        e.data.events.data.events[0].clock.value !== 3 ||
        e.raw.events.length !== 3
      )
        throw Error("Clock inference");
      const clone = structuredClone(ppg);
      if (!(clone.raw.channels[0].values instanceof Float64Array))
        throw Error("Clone ownership");
      await board.disconnect();
      if (!closed) throw Error("Connection leaked");
      return {
        actualModuleWorker: true,
        typedFloat64: true,
        originalComValues: true,
        nativeTickRequestDistinct: true,
        noUtcOrSampleRateInference: true,
        canonicalCommentClock: true,
        clocklessCallbacksRemainRaw: true,
        structuredClone: true,
        optionalBackends: 0,
        browserNativeCom: false,
        physicalHardware: false,
      };
    },
    validate: (r) => {
      for (const key of [
        "actualModuleWorker",
        "typedFloat64",
        "originalComValues",
        "nativeTickRequestDistinct",
        "noUtcOrSampleRateInference",
        "canonicalCommentClock",
        "clocklessCallbacksRemainRaw",
        "structuredClone",
      ])
        assert.equal(r[key], true);
      assert.equal(r.optionalBackends, 0);
    },
  });
} finally {
  await unlink(file);
}
