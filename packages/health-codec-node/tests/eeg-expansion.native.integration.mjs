import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdtemp, writeFile, unlink, rmdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createConnection, createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { createHealthApi } from "health-codec/api";
import {
  brainFlowProfiles,
  brainFlowProfileDevice,
  groupBrainFlowProfileBatch,
} from "../src/profiles.mjs";
import { ids, audit, source } from "./fixtures/eeg-expansion.mjs";
const libraryPath =
  process.env.HEALTH_CODEC_BRAINFLOW_LIBRARY ??
  fileURLToPath(
    new URL(
      "../../../.temp/health-codec-native-sdks/brainflow-5.23.0/BoardController.dll",
      import.meta.url,
    ),
  );
for (const id of ids)
  test(
    `actual5.23 ${id}: every selected preset plays full native matrices with exact semantic views and graceful close`,
    { skip: !existsSync(libraryPath), timeout: 15000 },
    async () => {
      const dir = await mkdtemp(join(tmpdir(), "health-codec-eeg-expansion-")),
        spec = brainFlowProfiles[id],
        files = [],
        params = {},
        head = createHealthApi({ head: brainFlowProfileDevice(id) }).device(
          "head",
        );
      try {
        for (const [preset, d] of Object.entries(audit.boards[spec.boardId])) {
          const file = join(dir, `synthetic-${preset}.tsv`);
          files.push(file);
          params[["file", "file_aux", "file_anc"][Number(preset)]] = file;
          await writeFile(
            file,
            Array.from({ length: 256 }, (_, sample) =>
              Array.from({ length: d.num_rows }, (_, row) =>
                row === d.timestamp_channel
                  ? 1700000000 + sample / d.sampling_rate
                  : row === d.marker_channel
                    ? 0
                    : row + sample / 1024,
              ).join("\t"),
            ).join("\n") + "\n",
          );
        }
        await head.start({
          source,
          libraryPath,
          playback: true,
          params,
          batchSamples: 16,
          capacitySamples: 256,
          leaseMs: 60000,
        });
        for (const [preset, d] of Object.entries(audit.boards[spec.boardId])) {
          const metric = Object.keys(spec.metrics).find(
              (m) => spec.metrics[m].preset === Number(preset),
            ),
            r = await head.read(metric);
          assert.equal(r.status, "ok");
          assert.equal(r.raw.channels.length, d.num_rows);
          assert.equal(r.raw.sampleRateHz, d.sampling_rate);
          assert(r.raw.timestamps.length > 0);
          const grouped = groupBrainFlowProfileBatch(r.raw, head.api.profile());
          for (const [m, route] of Object.entries(spec.metrics))
            if (route.preset === Number(preset)) {
              const rows = route.positions
                ? route.positions.map((p) => d[route.field][p])
                : d[route.field];
              assert.deepEqual(
                grouped.data[m].channels.map((c) => c.key),
                rows.map((n) => `row:${n}`),
              );
              for (const row of rows) {
                assert(r.raw.channels[row].values instanceof Float64Array);
                assert.equal(Math.floor(r.raw.channels[row].values[0]), row);
                assert.equal(r.raw.channels[row].unit, "unknown");
              }
              assert.strictEqual(grouped.data[m].timestamps, r.raw.timestamps);
            }
          assert.equal(r.raw.native.droppedSamples, null);
        }
        const ready = await head.api.connection().ready;
        assert.equal(
          ready.descriptors.length,
          Object.keys(audit.boards[spec.boardId]).length,
        );
        for (const d of ready.descriptors) {
          assert.equal(d.metadata.libraryVersion, "5.23.0");
          assert.equal(d.metadata.metadataBoard, spec.boardId);
          assert.equal(d.metadata.boardId, -3);
          assert.equal(
            d.metadata.samplingRate.source,
            "native-session-integer",
          );
        }
        await head.disconnect();
        assert.equal(head.api.lastCloseResult.forced, false);
        if (id === "biolistener") {
          const aux = createHealthApi({
            aux: brainFlowProfileDevice(id, { metrics: ["gyroscope"] }),
          }).device("aux");
          try {
            await aux.start({
              source,
              libraryPath,
              playback: true,
              params: { file_aux: params.file_aux },
              batchSamples: 16,
              capacitySamples: 256,
            });
            const reading = await aux.getGyroscope();
            assert.equal(reading.status, "ok");
            assert.equal(reading.data.gyroscope.sampleRateHz, 50);
            const ready = await aux.api.connection().ready;
            assert.equal(ready.descriptors.length, 1);
            assert.equal(ready.descriptors[0].metadata.preset, 1);
            await aux.disconnect();
            assert.equal(aux.api.lastCloseResult.forced, false);
          } finally {
            await aux.disconnect();
          }
        }
      } finally {
        await head.disconnect();
        for (const file of files) await unlink(file);
        await rmdir(dir);
      }
    },
  );
function packet(type, stamp, counter, data) {
  const b = Buffer.alloc(44);
  b[0] = 0xa0;
  b.writeUInt32LE(stamp, 1);
  b[5] = type;
  b.writeUInt32LE(counter, 6);
  b[10] = 0;
  for (let i = 0; i < 8; i++)
    type === 1
      ? b.writeUInt32LE(data[i], 11 + 4 * i)
      : b.writeFloatLE(data[i], 11 + 4 * i);
  b[43] = 0xc0;
  return b;
}
async function freePort() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  assert(port <= 65336);
  return port;
}
async function peer(port) {
  for (let i = 0; i < 100; i++) {
    const socket = createConnection({ host: "127.0.0.1", port });
    socket.setNoDelay(true);
    const connected = await new Promise((resolve) => {
      socket.once("connect", () => resolve(true));
      socket.once("error", () => resolve(false));
    });
    if (connected) return socket;
    socket.destroy();
    await delay(20);
  }
  throw Error(
    "Synthetic BioListener could not reach the explicit local SDK listener",
  );
}
test(
  "actual BioListener native reverse TCP accepts a simulated8-channel device,scales ADC,retains IMU/battery/chip temperature and source time offset",
  { skip: !existsSync(libraryPath), timeout: 15000 },
  async () => {
    const port = await freePort(),
      head = createHealthApi({
        head: brainFlowProfileDevice("biolistener"),
      }).device("head"),
      commands = [];
    let socket,
      pending = "";
    const starting = head.start({
      source,
      libraryPath,
      allowDiscovery: true,
      params: { ip_address: "127.0.0.1", ip_port: port, timeout: 3 },
      batchSamples: 8,
      capacitySamples: 128,
      leaseMs: 60000,
    });
    starting.catch(() => {});
    try {
      socket = await peer(port);
      socket.on("data", (bytes) => {
        pending += bytes.toString("utf8");
        let end;
        while ((end = pending.indexOf("\n")) >= 0) {
          const line = pending.slice(0, end);
          pending = pending.slice(end + 1);
          const c = JSON.parse(line);
          commands.push(c.command);
          if (c.command === 6) socket.end();
        }
      });
      await starting;
      assert(commands.includes(4));
      for (let n = 0; n < 50 && !commands.includes(5); n++) await delay(10);
      assert(commands.includes(5));
      const before = Date.now() / 1000;
      socket.write(
        packet(1, 1000, 10, [8388607, 8388608, 0, 100, 200, 300, 400, 500]),
      );
      const eeg = await head.getEeg();
      assert.equal(eeg.status, "ok");
      assert(
        Math.abs(
          eeg.data.eeg.channels[0].values[0] -
            (1200000 / (16777216 * 8)) * 8388607 * 2,
        ) < 1e-8,
      );
      assert(Math.abs(eeg.data.eeg.channels[1].values[0] + 150000) < 1e-8);
      assert.equal(eeg.raw.channels[0].values[0], 10);
      assert(
        eeg.raw.timestamps[0] >= before - 1 &&
          eeg.raw.timestamps[0] <= Date.now() / 1000 + 1,
      );
      socket.write(packet(2, 1020, 20, [1, 2, 3, 4, 5, 6, 42.5, 87.5]));
      const accel = await head.getAccelerometer();
      assert.equal(accel.status, "ok");
      const grouped = groupBrainFlowProfileBatch(accel.raw, head.api.profile());
      assert.deepEqual(
        grouped.data.accelerometer.channels.map((c) => c.values[0]),
        [1, 2, 3],
      );
      assert.deepEqual(
        grouped.data.gyroscope.channels.map((c) => c.values[0]),
        [4, 5, 6],
      );
      assert.equal(grouped.data.temperature.channels[0].values[0], 42.5);
      assert.equal(accel.raw.channels[8].values[0], 87.5);
      assert.equal(accel.raw.channels[0].values[0], 20);
      assert(
        Math.abs(accel.raw.timestamps[0] - eeg.raw.timestamps[0] - 0.02) < 1e-6,
      );
      await head.disconnect();
      assert.equal(head.api.lastCloseResult.forced, false);
      assert(commands.includes(6));
    } finally {
      socket?.destroy();
      await head.disconnect();
    }
  },
);
