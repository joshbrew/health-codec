// Repository-only synthetic audit. No vendor imports, downloads or device access.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { performance } from "node:perf_hooks";
import {
  decodeMentalabPacket,
  connectMentalabNative,
} from "../dist/local/mentalab-wire.js";
import {
  duplex,
  options,
  exg,
  join,
} from "../tests/fixtures/mentalab-native.mjs";

const root = new URL("../", import.meta.url);
const load = async (path) =>
  JSON.parse(await readFile(new URL(path, root), "utf8"));
const packets = await load("tests/fixtures/mentalab-wire-reference.json");
const commands = await load("tests/fixtures/mentalab-command-reference.json");
assert.equal(packets.facts.commit, commands.facts.commit);
const sourceRoot = process.argv[2];
assert.ok(
  sourceRoot,
  "Pass the already-audited pinned ExplorePy source folder;this script downloads nothing.",
);
const sourceFiles = [];
for (const expected of packets.facts.sourceFiles) {
  const bytes = await readFile(resolve(sourceRoot, expected.path));
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  assert.equal(sha256, expected.sha256, expected.path);
  assert.equal(bytes.length, expected.bytes);
  sourceFiles.push({ ...expected, matched: true });
}
assert.deepEqual(
  commands.facts.sourceFile,
  packets.facts.sourceFiles.find((f) => f.path.endsWith("/command.py")),
);

const ids = [62, 144, 146, 148, 150, 151, 152, 153, 208, 210];
const layouts = [];
for (const id of ids)
  for (const timestampBytes of [4, 8]) {
    const vector = packets.cases.find(
      (c) => c.id === id && c.timestampBytes === timestampBytes,
    );
    assert.ok(vector);
    const bytes = Uint8Array.from(Buffer.from(vector.hex, "hex"));
    const config = { profile: "explorepy-e0263d7", timestampBytes };
    const packet = decodeMentalabPacket(bytes, config);
    assert.equal(packet.kind, "exg");
    const channels = packet.data.counts.length,
      samples = packet.data.counts[0].length;
    for (let i = 0; i < 128; i++) decodeMentalabPacket(bytes, config);
    const iterations = 2048,
      start = performance.now();
    for (let i = 0; i < iterations; i++) {
      const decoded = decodeMentalabPacket(bytes, config);
      assert.equal(decoded.clock.ticks, BigInt(vector.ticks));
    }
    const elapsedMs = performance.now() - start;
    layouts.push({
      id,
      timestampBytes,
      channels,
      samplesPerChannel: samples,
      frameBytes: bytes.length,
      iterations,
      elapsedMs: +elapsedMs.toFixed(3),
      packetsPerSecond: Math.round((iterations * 1000) / elapsedMs),
    });
  }

const p = duplex(),
  c = await connectMentalabNative(options(p, { timeoutMs: 10000 }));
await c.read();
const total = 4096,
  burstPackets = 64;
const data = join(...Array.from({ length: burstPackets }, () => exg()));
let heartbeat = 0;
const timer = setInterval(() => heartbeat++, 0);
const start = performance.now();
let stats, cleanup;
try {
  for (let i = 0; i < total / burstPackets; i++) p.push(data);
  for (let i = 0; i < total; i++) {
    const row = await c.read();
    assert.equal(row.packet.kind, "exg");
    assert.equal(row.receivedPacketIndex, i + 1);
    assert.equal(row.packet.data.wireCounts[0], -8388608);
  }
  stats = c.stats();
  assert.equal(stats.queuedPackets, 0);
  assert.equal(stats.queuedBytes, 0);
  assert.equal(stats.discardedPackets, 0);
  assert.ok(stats.peakQueuedPackets <= 512);
  assert.ok(stats.peakQueuedBytes <= 8388608);
  assert.ok(heartbeat > 0);
} finally {
  clearInterval(timer);
  cleanup = await c.close();
}
assert.equal(cleanup.forced, false);
const elapsedMs = performance.now() - start;
const report = {
  schemaVersion: 1,
  integration: "mentalab",
  profile: "explorepy-e0263d7",
  reviewedAt: "2026-10-31",
  selectedBaseline: "implemented",
  directSteps: "3/3",
  sourceCommit: packets.facts.commit,
  sourceFiles,
  coverage: {
    registeredPacketIds: Object.keys(packets.facts.packetIds).map(Number),
    exgLayouts: ids,
    timestampBytes: [4, 8],
    packetReferenceCases: packets.cases.length,
    commandReferenceFrames: commands.cases.length,
    routes: [
      "finite-binary-recording",
      "passive-owned-byte-feed",
      "selected-gatt",
      "selected-usb",
      "explicit-host-duplex",
      "checked-lsl-profile",
      "optional-brainflow-profile",
    ],
    modelCertification: false,
    nativeControls: [
      "samplingRate",
      "impedance",
      "testSignal",
      "formatMemory",
      "resetSettings",
    ],
    commandOutcome: "applied:not-established",
    virtualChannelMask: "common host selection;not a guessed nativeA2 command",
    binaryTime: commands.facts.excludedBinaryTime,
  },
  lifecycle: {
    physicalReadersPerSource: 1,
    activeCommandsPerSource: 1,
    foregroundCursorsPerSource: 1,
    nativePacketYieldInterval: 128,
    fragmentedInputReadYieldInterval: 128,
    idleBusyPolling: false,
    fifo: "O(1),count and retained-storage bounds,no overwrite",
    unfinishedWrites:
      "no concurrent USB cleanup;owner quarantine until verified cleanup",
    receipts: "isolated snapshots from raw cursor and retained history",
    implicitSettings: false,
    clockPolicy:
      "exact source ticks and units,no automatic UTC/wrap/loss/resampling or fusion",
    defaultQueuedPackets: 512,
    hardQueuedPackets: 65536,
    defaultQueuedBytes: 8388608,
    hardQueuedBytes: 67108864,
    parserScratchBytes: 554,
    totalProcessOrDriverHeapBound: false,
    nativeAcquisitionStoppedConfirmed: false,
  },
  runtime: {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    runtimeDependencies: 0,
    vendorImports: false,
    optionalBackendsDownloaded: false,
    physicalHardware: false,
    browserWorkerEvidence: "evidence/reports/mentalab-wire-browser-validation.json",
  },
  syntheticThroughput: {
    method:
      "warm128;2048 decodes for each10 ExG layouts and2 timestamp widths;4096 native packets consumed through actual bounded FIFO;no timing threshold",
    decodedLayouts: layouts,
    native: {
      packets: total,
      sourceBurstPackets: burstPackets,
      elapsedMs: +elapsedMs.toFixed(3),
      packetsPerSecond: Math.round((total * 1000) / elapsedMs),
      timerHeartbeats: heartbeat,
      stats,
      cleanup,
    },
    interpretation:
      "Machine-specific synthetic diagnostic;not hardware/transport/clinical/sustained throughput acceptance;assertions and accounting add cost",
  },
  remaining: [
    "Priority1 physical/current firmware/driver/platform/sustained acceptance,last",
    "Verified firmware grammar for malformed binary-time serializer,separate USB marker port and clock synchronization",
    "Unspecified reduced/active-channel packet layouts and model-specific rate/control acceptance",
    "Computed electrode impedance/clinical validation;native mode,tone data and calibration remain accessible",
    "Device memory enumeration/download and application log/export contracts are separate from provided binary bytes/live frames",
  ],
};
await writeFile(
  new URL("evidence/audits/mentalab-native-audit.json", root),
  JSON.stringify(report, null, 2) + "\n",
);
console.log(
  JSON.stringify({
    result: "passed",
    sourceFiles: sourceFiles.length,
    layouts: layouts.length,
    nativePackets: total,
    heartbeat,
    peakQueuedPackets: stats.peakQueuedPackets,
    report: "evidence/audits/mentalab-native-audit.json",
    physicalHardware: false,
  }),
);
