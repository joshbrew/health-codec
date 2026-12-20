import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { config, descriptor, source } from "../tests/fixtures/mentalab.mjs";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
const stage = await mkdtemp(join(tmpdir(), "health-codec-mentalab-browser-")),
  file = join(stage, "source.json"),
  configs = [
    config(),
    config("orientation", { channelCount: 9 }),
    config("orientation"),
    config("markers"),
  ];
await writeFile(
  file,
  JSON.stringify({
    sources: configs.map((config) => ({
      config,
      descriptor: descriptor(config),
    })),
    source,
  }),
);
await runBrowserMediaProof({
  title: "Mentalab ExG,motion/quaternions and canonical marker events",
  resources: { "/source.json": file },
  proof: async function proof() {
    const { mentalabLslDevice } = await import("/core/local/mentalab.js"),
      { createHealthApi } = await import("/core/api/index.js"),
      f = await (await fetch("/source.json")).json();
    for (const s of f.sources) {
      let closed = false,
        sequence = 0;
      const d = s.descriptor,
        markers = s.config.kind === "markers",
        arrays = d.channels.map((_, i) =>
          markers
            ? ["sw_7", "sw_7", "日本語🙂"]
            : Float32Array.of(i + 1.25, -i - 2.5, NaN),
        ),
        times = Float64Array.of(12.5, 12.499, 12.499),
        c = {
          source: f.source,
          ready: Promise.resolve({ descriptors: [d] }),
          get closed() {
            return closed;
          },
          async close() {
            closed = true;
            return { forced: false };
          },
          async read() {
            return {
              source: f.source,
              streamId: d.id,
              sequence: sequence++,
              sampleRateHz: d.sampleRateHz,
              clockId: d.clockId,
              timestamps: times,
              channels: d.channels.map((ch, i) => ({
                ...ch,
                values: arrays[i],
              })),
              native: {
                bufferedSamples: 0,
                capacitySamples: 128,
                atCapacity: true,
                droppedSamples: null,
              },
            };
          },
        },
        board = createHealthApi({
          board: mentalabLslDevice(s.config, { connect: () => c }),
        }).device("board");
      await board.start({});
      const r =
        await board[
          markers
            ? "getEvents"
            : s.config.kind === "exg"
              ? "getEeg"
              : "getMagnetometer"
        ]();
      if (
        r.status !== "ok" ||
        r.raw.mentalab.clock !== "publisher-push-time-no-utc"
      )
        throw Error("Native timing/profile");
      arrays[0].fill(markers ? "changed" : 99);
      times.fill(0);
      if (
        r.raw.batch.timestamps[0] !== 12.5 ||
        r.raw.batch.channels[0].values[0] !== (markers ? "sw_7" : 1.25)
      )
        throw Error("Source array ownership");
      if (markers) {
        if (
          r.data.events.data.events[2].code.value !== "日本語🙂" ||
          r.data.events.done !== false ||
          r.raw.mentalab.manufacturer !== null
        )
          throw Error("Canonical string markers");
      } else if (s.config.kind === "orientation") {
        if (
          r.raw.mentalab.channels.length !== 13 ||
          Boolean(r.data.magnetometer.quaternion) !==
            (s.config.channelCount === 13) ||
          r.data.magnetometer.unit !== "mgauss"
        )
          throw Error("Motion/quaternion metadata");
      } else if (
        !(r.data.eeg.channels[0].values instanceof Float32Array) ||
        !Number.isNaN(r.data.eeg.channels[0].values[2])
      )
        throw Error("Float32 ExG");
      await board.disconnect();
      if (!closed) throw Error("Cleanup");
    }
    return {
      actualModuleWorker: true,
      outletLayouts: 4,
      ownedFloat32AndStrings: true,
      unicodeCanonicalEvents: true,
      nineDataThirteenDescriptions: true,
      nativeMotionUnits: true,
      originalSourceTimes: true,
      browserNativeLsl: false,
      optionalBackendsInstalled: 0,
      physicalHardware: false,
    };
  },
  validate(r) {
    assert.equal(r.outletLayouts, 4);
    assert.equal(r.unicodeCanonicalEvents, true);
  },
});
