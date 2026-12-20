/** Original synthetic structural-GATT resource proof;no radio,SDK or vendor runtime. */
import assert from "node:assert/strict";
import {
  setImmediate as yieldHost,
  setTimeout as sleep,
} from "node:timers/promises";
import { writeFile } from "node:fs/promises";
import { connectMendi, mendiDevice } from "../dist/local/mendi.js";
import { createHealthApi } from "../dist/api/index.js";
import { mendiGattFixture } from "../tests/fixtures/mendi-gatt.mjs";
const variable = (n) => {
  let value = BigInt.asUintN(64, BigInt(n));
  const a = [];
  do {
    const byte = Number(value & 127n);
    value >>= 7n;
    a.push(byte | (value ? 128 : 0));
  } while (value);
  return a;
};
const words = [
    -32768, 32767, -1, -2147483648, 2147483647, 0, 36.5, 2147483647,
    -2147483648, 0, 1, -1, 2, 3, 4, 5,
  ],
  fields = [
    "acc_x",
    "acc_y",
    "acc_z",
    "ang_x",
    "ang_y",
    "ang_z",
    "temp",
    "ir_l",
    "red_l",
    "amb_l",
    "ir_r",
    "red_r",
    "amb_r",
    "ir_p",
    "red_p",
    "amb_p",
  ];
const source = [];
for (let i = 0; i < 16; i++) {
  if (i === 6) {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setFloat32(0, words[i], true);
    source.push(...variable((i + 1) * 8 + 5), ...b);
  } else source.push(...variable((i + 1) * 8), ...variable(words[i]));
}
const bytes = Uint8Array.from(source),
  frames = 100000,
  f = mendiGattFixture();
let c,
  seen = 0,
  checksum = 0,
  firstRaw,
  lastSequence = -1,
  peakReadings = 0,
  peakAccounting = 0;
c = await connectMendi({
  ...f.options,
  onReading: (r) => {
    assert.equal(r.packet.kind, "frame");
    assert.equal(r.packet.fields.length, 16);
    assert.equal(r.clock.kind, "host-receipt");
    for (let i = 0; i < 16; i++)
      assert.equal(r.packet.value[fields[i]], words[i]);
    checksum +=
      r.packet.value.acc_x + r.packet.value.ir_l + r.packet.value.temp;
    assert.equal(r.sequence, seen++);
    lastSequence = r.sequence;
    firstRaw ??= r.packet.raw;
    const stats = c.stats();
    peakReadings = Math.max(peakReadings, stats.pendingReadings);
    peakAccounting = Math.max(peakAccounting, stats.retainedBytes);
  },
});
let timer,
  heartbeats = 0,
  native;
try {
  const before = { reads: f.state.reads.length, writes: f.state.writes.length };
  await sleep(10);
  assert.equal(c.stats().received, 0);
  assert.deepEqual(
    { reads: f.state.reads.length, writes: f.state.writes.length },
    before,
  );
  await c.start();
  timer = setInterval(() => heartbeats++, 1);
  const started = performance.now();
  for (let i = 0; i < frames; i++) {
    f.emit("frame", bytes);
    await Promise.resolve();
    if ((i & 255) === 255) await yieldHost();
  }
  const elapsedMs = performance.now() - started;
  clearInterval(timer);
  timer = undefined;
  assert.equal(seen, frames);
  assert.equal(lastSequence, frames - 1);
  assert.equal(checksum, frames * (words[0] + words[7] + words[6]));
  assert.deepEqual([...firstRaw], [...bytes]);
  assert.ok(peakReadings <= 4);
  assert.ok(peakAccounting <= 262144);
  assert.equal(c.stats().pendingReadings, 0);
  assert.equal(c.stats().retainedBytes, 0);
  assert.equal(f.state.reads.length, 2);
  assert.equal(f.state.writes.length, 0);
  assert.ok(heartbeats > 0);
  const stop = await c.stop(),
    atStop = c.stats().received;
  f.emit("frame", bytes);
  await sleep(10);
  assert.equal(c.stats().received, atStop);
  assert.equal(stop.notificationsStopped, true);
  const close = await c.close();
  assert.equal(close.forced, false);
  assert.equal(close.linkClosed, true);
  native = {
    frames,
    valuesPerFrame: 16,
    comparedNativeValues: frames * 16,
    rawBytesPerFrame: bytes.length,
    totalRawBytes: frames * bytes.length,
    readinessWaveformReads: 0,
    idleExtraGattReads: 0,
    waveformPollingCalls: 0,
    peakOutstandingReadings: peakReadings,
    peakRetainedAccountingBytes: peakAccounting,
    configuredOutstandingLimit: 4,
    configuredRetainedAccountingLimit: 262144,
    afterPumpOutstanding: 0,
    afterPumpAccountingBytes: 0,
    postStopAdditionalReadings: 0,
    gattIdentityReads: f.state.reads.length,
    automaticWrites: f.state.writes.length,
    starts: f.state.starts.length,
    stops: f.state.stops.length,
    firstRawUnchanged: true,
    eventLoopHeartbeats: heartbeats,
    elapsedMs,
    close,
  };
} finally {
  clearInterval(timer);
  await c.close();
}
const g = mendiGattFixture({
    onStart: (kind, { emit }) => {
      if (kind === "frame") emit(kind, bytes);
    },
  }),
  board = createHealthApi({
    head: mendiDevice({
      ...g.options,
      controls: ["optical"],
      enableOpticalOnStart: true,
    }),
  }).device("head");
let iterator, common;
try {
  await board.start({});
  const session = board.api.connection();
  iterator = board.stream("nirs")[Symbol.asyncIterator]();
  let result = await iterator.next(),
    commonFrames = 1,
    peak = board.api.bufferStats().retainedReadings;
  assert.equal(result.value.raw.packet.value.acc_x, words[0]);
  assert.equal(result.value.data.nirs.channels.left.ir, words[7]);
  for (let i = 1; i < 4096; i++) {
    const next = iterator.next();
    await Promise.resolve();
    g.emit("frame", bytes);
    peak = Math.max(peak, board.api.bufferStats().retainedReadings);
    result = await next;
    assert.equal(result.done, false);
    assert.equal(result.value.raw.packet.value.red_l, words[8]);
    commonFrames++;
  }
  await iterator.return();
  iterator = undefined;
  await yieldHost();
  const buffer = board.api.bufferStats(),
    stopReceipt = board.api.lastStopResult;
  assert.equal(stopReceipt.opticalDisableWriteCompleted, true);
  assert.equal(stopReceipt.nativeAcquisitionStopped, false);
  assert.equal(buffer.retainedReadings, 0);
  assert.equal(buffer.retainedBytes, 0);
  assert.equal(session.stats().pendingReadings, 0);
  assert.equal(g.state.writes.length, 2);
  assert.equal(g.state.starts.length, 1);
  assert.equal(g.state.stops.length, 1);
  const count = session.stats().received;
  g.emit("frame", bytes);
  assert.equal(session.stats().received, count);
  await board.disconnect();
  const close = await session.close();
  assert.equal(close.forced, false);
  common = {
    frames: commonFrames,
    peakBufferedReadings: peak,
    configuredDefaultBufferLimit: 4,
    afterReturnBufferedReadings: buffer.retainedReadings,
    afterReturnRetainedBytes: buffer.retainedBytes,
    afterReturnNativeOutstanding: session.stats().pendingReadings,
    selectedSubscriptions: g.state.starts.length,
    acknowledgedUnsubscribes: g.state.stops.length,
    opticalEnableDisableWrites: g.state.writes.length,
    postReturnAdditionalReadings: 0,
    stopReceipt,
    close,
  };
} finally {
  await iterator?.return();
  await board.disconnect();
}
const proof = {
  syntheticStructuralGatt: true,
  native,
  common,
  totalProcessRamBoundClaim: false,
  physicalBleThroughputClaim: false,
  realTimeLatencyGuarantee: false,
  physicalHardware: false,
  vendorRuntimeExecuted: false,
  optionalBackendsInstalled: 0,
};
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify(proof, null, 2) + "\n",
    "utf8",
  );
console.log(JSON.stringify(proof));
