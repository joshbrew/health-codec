import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "Unisens Blob recording and typed finite streams in a browser worker",
  resources: {
    "/unisens-reference.json": new URL(
      "../tests/fixtures/unisens-reference.json",
      import.meta.url,
    ),
  },
  proof: async function proof() {
    const { openUnisens, unisensFiles, unisensDevice } =
        await import("/core/files/unisens.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      ref = await (await fetch("/unisens-reference.json")).json();
    const source = () =>
      unisensFiles(
        new Blob([ref.header]),
        Object.fromEntries(
          Object.entries(ref.files).map(([id, bytes]) => [
            id,
            new Blob([Uint8Array.from(bytes)]),
          ]),
        ),
      );
    const r = await openUnisens(source(), { rowsPerBlock: 2 });
    let checked = 0;
    try {
      for (const [id, expected] of Object.entries(ref.expected)) {
        const blocks = [];
        for await (const b of r.blocks(id)) blocks.push(b);
        if (blocks.length !== 2 || !blocks[1].done || blocks[0].done)
          throw Error("Finite cursor loss");
        for (let channel = 0; channel < 2; channel++) {
          const actual = blocks.flatMap((b) =>
            Array.from(b.channels[channel].digital),
          );
          for (let i = 0; i < actual.length; i++) {
            const token = expected.values[channel][i];
            if (typeof actual[i] === "bigint") {
              if (actual[i] !== BigInt(token)) throw Error("Integer loss");
            } else {
              const value =
                token === "nan"
                  ? NaN
                  : token === "inf"
                    ? Infinity
                    : token === "-inf"
                      ? -Infinity
                      : Number(token);
              if (!Object.is(actual[i], value)) throw Error("Numeric loss");
            }
          }
        }
        checked++;
      }
      if (r.metadata().timestampStart !== "2024-11-03T01:30:00.123456789")
        throw Error("Calendar conversion");
    } finally {
      await r.close();
    }
    const b = createHealthApi({
      recording: unisensDevice(
        {
          ecg: { id: "signal_int16_LITTLE.bin", dataType: "int16" },
          events: { id: "events.xml" },
        },
        {
          source: {
            targetUserId: "owner",
            connectionId: "fixture",
            deviceId: "dataset",
            transport: "file",
          },
          open: () => source(),
          parser: { rowsPerBlock: 1 },
        },
      ),
    }).device("recording");
    await b.start({});
    try {
      const signal = await b.getEcg();
      if (
        signal.status !== "ok" ||
        !(signal.data.ecg.channels[0].digital instanceof Int16Array)
      )
        throw Error("Typed getter loss");
      const events = [];
      for await (const e of b.stream("events"))
        events.push(...e.data.events.data.events);
      const clone = structuredClone({ signal, events });
      if (
        clone.events[1].clock.index !== 9007199254740993n ||
        clone.events[0].clock.value !== "1.25"
      )
        throw Error("Event clock loss");
    } finally {
      await b.disconnect();
    }
    return {
      actualModuleWorker: true,
      blobRangeInput: true,
      binaryProfiles: checked,
      allTenTypesBothEndian: true,
      exact64BitIntegers: true,
      finiteIndependentCursors: true,
      canonicalEvents: true,
      naiveCalendarPreserved: true,
      structuredClone: true,
      optionalBackends: 0,
      realSensorExport: false,
    };
  },
  validate(r) {
    assert.equal(r.binaryProfiles, 40);
    for (const key of [
      "actualModuleWorker",
      "blobRangeInput",
      "allTenTypesBothEndian",
      "exact64BitIntegers",
      "finiteIndependentCursors",
      "canonicalEvents",
      "naiveCalendarPreserved",
      "structuredClone",
    ])
      assert.equal(r[key], true);
    assert.equal(r.optionalBackends, 0);
  },
});
