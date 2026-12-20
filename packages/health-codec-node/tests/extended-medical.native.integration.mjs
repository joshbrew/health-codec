import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { mkdtemp, rm, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, dirname, basename, join } from "node:path";
import { createHealthApi } from "health-codec/api";
import {
  brainFlowProfiles,
  brainFlowProfileDevice,
  groupBrainFlowProfileBatch,
} from "../src/profiles.mjs";
const fixture = JSON.parse(
  await readFile(
    new URL(
      "./fixtures/extended-medical/brainflow-5.23.0.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
// Explicit SDK override makes this fixture reusable on Linux/macOS as well; only Windows has been validated here.
const libraryPath =
  process.env.HEALTH_CODEC_BRAINFLOW_LIBRARY ??
  fileURLToPath(
    new URL(
      "../../../.temp/health-codec-native-sdks/brainflow-5.23.0/BoardController.dll",
      import.meta.url,
    ),
  );
const ids = Object.keys(brainFlowProfiles).filter(
  (id) =>
    id.startsWith("oymotion-") ||
    id.startsWith("synchroni-") ||
    id === "enophone",
);
const source = {
  targetUserId: "synthetic-only",
  connectionId: "extended-playback",
  deviceId: "synthetic-recording",
  transport: "file",
};
for (const id of ids)
  test(
    `actual native5.23 ${id}: full-matrix playback, semantic rows, rate and graceful close`,
    { skip: !existsSync(libraryPath), timeout: 15000 },
    async () => {
      const dir = await mkdtemp(join(tmpdir(), "health-codec-extended-")),
        file = join(dir, "synthetic.tsv"),
        spec = brainFlowProfiles[id],
        d = fixture.boards[spec.boardId][0];
      const head = createHealthApi({ head: brainFlowProfileDevice(id) }).device(
        "head",
      );
      try {
        // Independent TSV writer: native playback files are samples in rows, channels in columns.
        const samples =
          Array.from({ length: 256 }, (_, s) =>
            Array.from({ length: d.num_rows }, (_, r) =>
              r === d.timestamp_channel
                ? 1700000000 + s / d.sampling_rate
                : r === d.marker_channel
                  ? 0
                  : r + s / 1024,
            ).join("\t"),
          ).join("\n") + "\n";
        await writeFile(file, samples);
        const result = await head.setup({
          source,
          libraryPath,
          playback: true,
          params: { file },
          batchSamples: 16,
          capacitySamples: 256,
        });
        assert.equal(result.status, "ready", JSON.stringify(result));
        const first = Object.keys(spec.metrics)[0],
          r = await head.read(first);
        assert.equal(r.status, "ok");
        assert.equal(r.raw.channels.length, d.num_rows);
        assert.equal(r.raw.sampleRateHz, d.sampling_rate);
        assert.ok(r.raw.timestamps.length > 0);
        assert.equal(r.raw.native.droppedSamples, null);
        const grouped = groupBrainFlowProfileBatch(r.raw, head.api.profile());
        for (const [metric, route] of Object.entries(spec.metrics)) {
          assert.deepEqual(
            grouped.data[metric].channels.map((c) => c.key),
            d[route.field].map((row) => `row:${row}`),
          );
          for (const row of d[route.field])
            assert.equal(Math.floor(r.raw.channels[row].values[0]), row);
          assert.strictEqual(grouped.data[metric].timestamps, r.raw.timestamps);
        }
        const ready = await head.api.connection().ready;
        assert.equal(ready.descriptors[0].metadata.libraryVersion, "5.23.0");
        assert.equal(ready.descriptors[0].metadata.metadataBoard, spec.boardId);
        assert.equal(
          ready.descriptors[0].metadata.samplingRate.source,
          "native-session-integer",
        );
        await head.disconnect();
        assert.equal(head.api.lastCloseResult.forced, false);
      } finally {
        await head.disconnect();
        const target = resolve(dir);
        assert.equal(dirname(target), resolve(tmpdir()));
        assert.ok(basename(target).startsWith("health-codec-extended-"));
        await rm(target, { recursive: true, force: true });
      }
    },
  );
