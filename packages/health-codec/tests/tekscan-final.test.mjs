import test from "node:test";
import assert from "node:assert/strict";
import { openTekscanMovie, tekscanMovieDevice } from "../dist/files/tekscan.js";
import { createHealthApi } from "../dist/api/index.js";
import { movie, source, expected, bytes } from "./fixtures/tekscan.mjs";
async function template() {
  const c = await openTekscanMovie(bytes(movie()), { source, expected });
  try {
    return await c.read();
  } finally {
    await c.close();
  }
}
test("8192 structural frames preserve shared cells/status/clocks without startup or idle pulls", async () => {
  const raw = await template(),
    header = Object.freeze({ ...raw.header, endFrame: 8192 });
  let reads = 0,
    closes = 0;
  const native = {
    source,
    get closed() {
      return closes > 0;
    },
    metadata: () => header,
    async read() {
      return {
        ...raw,
        header,
        frame: { ...raw.frame, number: ++reads },
        done: reads === 8192,
      };
    },
    async close() {
      closes++;
      return { forced: false };
    },
  };
  const d = createHealthApi({
    foot: tekscanMovieDevice(
      { profile: true, pressure: { unit: "PSI" } },
      { connect: () => native },
    ),
  }).device("foot");
  try {
    await d.start({});
    await d.getProfile();
    assert.equal(reads, 0);
    let count = 0;
    for await (const r of d.stream("pressure")) {
      assert.equal(r.status, "ok");
      assert.equal(r.data.pressure.frame, r.raw.frame);
      assert.equal(r.raw.frame.cells, raw.frame.cells);
      assert.equal(r.raw.frame.rawHeader, raw.frame.rawHeader);
      assert.equal(r.raw.frame.elapsedSeconds, 0);
      assert.equal(r.raw.frame.cells[0], "B");
      count++;
    }
    assert.equal(count, 8192);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(reads, 8192);
  } finally {
    await d.disconnect();
  }
  assert.equal(closes, 1);
});
test("malformed custom-connector geometry,frame range or completion closes before exposure", async () => {
  const raw = await template();
  for (const change of [
    (r) => {
      r.frame = { ...r.frame, shape: [1, 6] };
    },
    (r) => {
      r.frame = { ...r.frame, cells: r.frame.cells.slice(1) };
    },
    (r) => {
      r.frame = { ...r.frame, number: 99 };
    },
    (r) => {
      r.done = "yes";
    },
  ]) {
    let closes = 0;
    const r = { ...raw };
    change(r);
    const native = {
      source,
      get closed() {
        return closes > 0;
      },
      metadata: () => raw.header,
      async read() {
        return r;
      },
      async close() {
        closes++;
      },
    };
    const d = createHealthApi({
      foot: tekscanMovieDevice(
        { pressure: { unit: "PSI" } },
        { connect: () => native },
      ),
    }).device("foot");
    await d.start({});
    assert.equal((await d.getPressure()).status, "source-error");
    assert.equal(closes, 1);
    await d.disconnect();
    assert.equal(closes, 1);
  }
});
