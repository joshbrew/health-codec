import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  connectMentalabNative,
  connectMentalabWire,
  mentalabNativeDevice,
  encodeMentalabCommand,
  mentalabCommandStamp,
  mentalabUsbStreamCommand,
  mentalabBluetoothRequest,
  mentalabUsbRequest,
} from "../dist/local/mentalab-wire.js";
import { createHealthApi } from "../dist/api/index.js";
import {
  source,
  config,
  frame,
  exg,
  join,
  info,
  ack,
  status,
  duplex,
  options,
  responding,
  bleDevice,
  usbPort,
} from "./fixtures/mentalab-native.mjs";
const code = (c) => (e) => e.code === c,
  tick = () => new Promise((r) => setTimeout(r, 0));
const reference = JSON.parse(
  await readFile(
    new URL("./fixtures/mentalab-command-reference.json", import.meta.url),
    "utf8",
  ),
);

test("packed immediate acquisition yields to host timers before exhausting its packet budget", async () => {
  const total = 384,
    p = duplex(),
    c = await connectMentalabNative(options(p));
  await c.read();
  try {
    p.push(join(...Array.from({ length: total }, () => exg())));
    await tick();
    const count = c.stats().queuedPackets;
    assert.ok(count > 0 && count <= 128, `packets before host timer:${count}`);
    for (let i = 0; i < total; i++) {
      const row = await c.read();
      assert.equal(row.packet.kind, "exg");
      assert.equal(row.receivedPacketIndex, i + 1);
    }
    assert.equal(c.stats().discardedPackets, 0);
    assert.equal(c.stats().queuedBytes, 0);
  } finally {
    await c.close();
  }
});

test("abort runs during a continuously ready native feed instead of waiting for capacity failure", async () => {
  const controller = new AbortController(),
    p = duplex(),
    c = await connectMentalabNative(options(p, { signal: controller.signal }));
  await c.read();
  p.push(join(...Array.from({ length: 384 }, () => exg())));
  const abort = new Promise((resolve) =>
    setTimeout(() => {
      controller.abort();
      resolve();
    }, 0),
  );
  await abort;
  assert.equal(c.lastFailure.code, "aborted");
  assert.ok(c.stats().peakQueuedPackets <= 128);
  assert.equal((await c.close()).failure.code, "aborted");
});

test("returned native receipts cannot rewrite the retained transaction or later metadata snapshots", async () => {
  const c = await connectMentalabNative(
    options(responding(), { controls: ["samplingRate"] }),
  );
  try {
    const receipt = await c.setSamplingRate(500);
    receipt.ack.data.opcode = 0;
    receipt.status.data.status = 0;
    receipt.status.raw.fill(0);
    receipt.command.sampleRateHz = 250;
    receipt.bytes.fill(0);
    const first = c.metadata().native.lastCommand;
    assert.equal(first.ack.data.opcode, 0xa1);
    assert.equal(first.status.data.status, 255);
    assert.equal(first.command.command.sampleRateHz, 500);
    assert.equal(first.command.bytes[8], 0xa1);
    first.status.data.status = 10;
    assert.equal(c.metadata().native.lastCommand.status.data.status, 255);
  } finally {
    await c.close();
  }
});

test("USB cleanup never overlaps an unresolved host setting write and leaves its ownership quarantined", async () => {
  let release,
    pending = false,
    overlapped = false;
  const p = duplex([], (b, port) => {
    if (pending) overlapped = true;
    if (b[0] === 0xe4) port.push(info());
    if (b[0] === 0xa0) {
      pending = true;
      return new Promise((resolve) => {
        release = () => {
          pending = false;
          resolve();
        };
      });
    }
  });
  const c = await connectMentalabNative(
    options(p, {
      transport: { kind: "host", protocol: "usb", openPort: () => p },
      controls: ["samplingRate"],
      timeoutMs: 3000,
      closeTimeoutMs: 20,
    }),
  );
  const command = c.setSamplingRate(500),
    failure = assert.rejects(command, code("closed"));
  await tick();
  assert.equal(pending, true);
  const report = await c.close();
  await failure;
  assert.equal(report.forced, true);
  assert.equal(report.usbStopWriteCompleted, false);
  assert.equal(overlapped, false);
  assert.deepEqual(
    p.writes.map((b) => b[0]),
    [0xe5, 0xe4, 0xa0],
  );
  release();
  await tick();
});
test("346 source serializer vectors cover all source control kinds,u8 masks,rates and exact high-hex command stamps", () => {
  assert.equal(reference.cases.length, 346);
  for (const c of reference.cases) {
    const stamp = mentalabCommandStamp(BigInt(c.unixNanoseconds)),
      encoded = encodeMentalabCommand(c.command, stamp);
    assert.equal(Buffer.from(stamp).toString("hex"), c.stampHex);
    assert.equal(Buffer.from(encoded.bytes).toString("hex"), c.hex);
    assert.equal(encoded.bytes.length, 14);
  }
  assert.deepEqual(
    [...mentalabUsbStreamCommand(true)],
    [...Array(10).fill(0xe4), 175, 190, 173, 222],
  );
  assert.deepEqual(
    [...mentalabUsbStreamCommand(false)],
    [...Array(10).fill(0xe5), 175, 190, 173, 222],
  );
  assert.equal(reference.facts.excludedBinaryTime.actualFrameBytes, 64);
  assert.equal(
    reference.facts.excludedBinaryTime.expectedFrameFromDeclaredLength,
    44,
  );
});
test("invalid encodings and grants never become arbitrary opcodes,virtual masks or malformed RTC commands", async () => {
  for (const c of [
    { kind: "samplingRate", sampleRateHz: 123 },
    { kind: "impedance", enabled: 1 },
    { kind: "testSignal", channelMask: 256 },
    { kind: "formatMemory", yes: true },
    { kind: "binaryTime" },
    { kind: "channelMask", channelMask: 255 },
  ])
    assert.throws(
      () => encodeMentalabCommand(c, new Uint8Array(4)),
      code("input"),
    );
  assert.throws(
    () =>
      encodeMentalabCommand(
        { kind: "samplingRate", sampleRateHz: 250 },
        new Uint8Array(8),
      ),
    code("input"),
  );
  assert.throws(() => mentalabCommandStamp(-1n), code("input"));
  for (const extra of [
    { controls: ["other"] },
    { controls: ["impedance", "impedance"] },
    { maxQueuedBytes: 1 },
    { expectedInfo: {} },
    { commandTimeNs: 12 },
    { transport: { kind: "host", protocol: "guess", openPort() {} } },
  ])
    await assert.rejects(
      connectMentalabNative(options(duplex(), extra)),
      code("input"),
    );
});
test("read-only registration is inert and ungranted tools are absent;source options and setup remain host-pinned", async () => {
  let opens = 0;
  const p = duplex(),
    o = options(p);
  o.transport.openPort = () => {
    opens++;
    return p;
  };
  const definition = mentalabNativeDevice({ exgPacketId: 151, eeg: [0] }, o);
  assert.equal(opens, 0);
  await assert.rejects(
    definition.setup(
      { transport: {} },
      { signal: new AbortController().signal },
    ),
    code("ownership"),
  );
  assert.equal(opens, 0);
  const device = createHealthApi({ d: definition }).device("d");
  await device.start({});
  assert.equal(opens, 1);
  assert.equal(device.api.connection().setSamplingRate, undefined);
  assert.equal(device.api.connection().formatMemory, undefined);
  assert.equal(p.writes.length, 0);
  const profile = await device.getProfile();
  assert.equal(profile.data.profile.native.observedInfoId, 99);
  await device.disconnect();
});
test("live raw acquisition preserves every packet,exact source clocks and native mode provenance", async () => {
  const p = duplex([
      join(
        info(),
        exg(),
        frame(194, Uint8Array.of(255, 255), 8, 18446744073709551615n),
      ),
    ]),
    c = await connectMentalabNative(options(p));
  const first = await c.read(),
    eeg = await c.read(),
    event = await c.read();
  assert.equal(first.packet.kind, "info");
  assert.equal(eeg.packet.kind, "exg");
  assert.equal(eeg.packet.data.wireCounts[0], -8388608);
  assert.equal(eeg.native.protocol, "ble");
  assert.equal(eeg.native.impedanceMode, "observed-disabled");
  assert.equal(event.packet.clock.ticks, 18446744073709551615n);
  assert.equal(event.done, false);
  assert.equal(c.stats().deliveredPackets, 3);
  const close = await c.close();
  assert.equal(close.forced, false);
  assert.equal(close.nativeAcquisitionStopped, false);
  assert.equal(close.usbStopWriteCompleted, null);
});
test("native control replies coexist with the data cursor and unknown status never becomes applied:true", async () => {
  const p = responding(),
    c = await connectMentalabNative(
      options(p, {
        controls: [
          "samplingRate",
          "impedance",
          "testSignal",
          "formatMemory",
          "resetSettings",
        ],
        commandTimeNs: () => 1700000000123456789n,
      }),
    );
  await c.read();
  const r = await c.setSamplingRate(500);
  assert.equal(r.opcode, 0xa1);
  assert.equal(r.status.data.status, 255);
  assert.equal(r.applied, "not-established");
  assert.equal(r.transportWriteCompleted, true);
  assert.equal(r.operationIndex, 0);
  const rows = [await c.read(), await c.read(), await c.read()];
  assert.deepEqual(
    rows.map((r) => r.packet.kind),
    ["ack", "exg", "command-status"],
  );
  assert.equal(rows[1].packet.data.counts[7][0], -8388608);
  assert.notEqual(r.ack, rows[0].packet);
  await c.setImpedanceMode(true);
  await c.setTestSignal(255);
  await c.formatMemory();
  await c.resetSettings();
  assert.deepEqual(
    p.writes.map((b) => b[8]),
    [0xa1, 0xa7, 0xaa, 0xa3, 0xa8],
  );
  assert.equal(c.metadata().native.lastCommand.state, "replies-received");
  await c.close();
});
test("settings are validated before clock/write admission and failed local input leaves the connection usable", async () => {
  let clocks = 0;
  const p = responding(),
    c = await connectMentalabNative(
      options(p, {
        controls: ["samplingRate"],
        commandTimeNs: () => {
          clocks++;
          return 1n;
        },
      }),
    );
  await assert.rejects(c.setSamplingRate(1), code("input"));
  assert.equal(clocks, 0);
  assert.equal(p.writes.length, 0);
  assert.equal(c.closed, false);
  await c.setSamplingRate(250);
  assert.equal(clocks, 1);
  await c.close();
});
test("one command and one packet reader are independent exclusive leases;busy never transmits a duplicate command", async () => {
  let writing;
  const p = duplex([info()], (b, port) => {
    writing = b;
  });
  const c = await connectMentalabNative(
    options(p, { controls: ["samplingRate", "impedance"] }),
  );
  await c.read();
  const read = c.read(),
    command = c.setSamplingRate(1000);
  await tick();
  await assert.rejects(c.read(), code("busy"));
  await assert.rejects(c.setImpedanceMode(true), code("busy"));
  assert.equal(p.writes.length, 1);
  p.push(join(ack(writing[8]), exg(), status(writing[8])));
  assert.equal((await read).packet.kind, "ack");
  await command;
  assert.equal((await c.read()).packet.kind, "exg");
  await c.close();
});
test("wrong opcode replies remain raw;matching status before ACK fails closed instead of satisfying a transaction", async () => {
  const p = duplex([info()], (b, p) =>
      p.push(join(ack(0xaa), status(0xaa, 7), ack(b[8]), status(b[8], 9))),
    ),
    c = await connectMentalabNative(options(p, { controls: ["samplingRate"] }));
  await c.read();
  const r = await c.setSamplingRate(250);
  assert.equal(r.status.data.status, 9);
  assert.deepEqual(
    [(await c.read()).packet.data.opcode, (await c.read()).packet.data.opcode],
    [0xaa, 0xaa],
  );
  await c.close();
  const bad = duplex([info()], (b, p) => p.push(status(b[8]))),
    failed = await connectMentalabNative(
      options(bad, { controls: ["samplingRate"] }),
    );
  await assert.rejects(failed.setSamplingRate(250), code("format"));
  assert.equal(failed.closed, true);
  assert.equal((await failed.close()).failure.code, "format");
});
test("ACK/status do not publish a receipt before the native write itself settles", async () => {
  let finish;
  const p = duplex([info()], (b, p) => {
      p.push(join(ack(b[8]), status(b[8])));
      return new Promise((r) => (finish = r));
    }),
    c = await connectMentalabNative(options(p, { controls: ["samplingRate"] }));
  let settled = false;
  const command = c.setSamplingRate(250).then((r) => {
    settled = true;
    return r;
  });
  await tick();
  assert.equal(settled, false);
  finish();
  assert.equal((await command).transportWriteCompleted, true);
  await c.close();
});
test("missing replies and corrupt live packets close the owned source with explicit failure", async () => {
  const p = duplex([info()]),
    c = await connectMentalabNative(
      options(p, { controls: ["impedance"], commandTimeoutMs: 15 }),
    );
  await assert.rejects(c.setImpedanceMode(true), code("deadline"));
  assert.equal(c.closed, true);
  assert.equal((await c.close()).failure.code, "deadline");
  assert.equal(p.closed, true);
  const corrupted = exg();
  corrupted[corrupted.length - 1] ^= 1;
  const other = duplex([info()]),
    bad = await connectMentalabNative(options(other));
  other.push(corrupted);
  await tick();
  assert.equal(bad.lastFailure.code, "format");
  await bad.close();
});
test("INFO pins are checked before readiness and later drift closes rather than retargeting the source", async () => {
  const wrong = duplex([info(8, 999)]);
  await assert.rejects(
    connectMentalabNative(
      options(wrong, { expectedInfo: { id: 99, firmwareWord: 1234 } }),
    ),
    code("ownership"),
  );
  assert.equal(wrong.closed, true);
  const p = duplex(),
    c = await connectMentalabNative(
      options(p, {
        expectedInfo: { boardId: "Explore_Test123", firmwareWord: 1234 },
      }),
    );
  const initial = await c.read();
  initial.packet.data.adcMaskMsbFirst[0] = 0;
  assert.equal(c.metadata().latestInfo.adcMaskMsbFirst[0], 1);
  p.push(info(8, 999));
  await tick();
  assert.equal(c.lastFailure.code, "ownership");
  await c.close();
});
test("queue packet/byte overflow is bounded and fails without overwrite;close reports discarded retained data", async () => {
  for (const extra of [{ maxQueuedPackets: 2 }, { maxQueuedBytes: 1024 }]) {
    const p = duplex();
    let c;
    try {
      c = await connectMentalabNative(options(p, extra));
      p.push(join(...Array.from({ length: 8 }, () => exg())));
      await tick();
      assert.equal(c.closed, true);
      assert.equal(c.lastFailure.code, "capacity");
      const report = await c.close();
      assert.equal(report.failure.code, "capacity");
      assert.ok(
        c.stats().peakQueuedPackets <= 2 || extra.maxQueuedBytes !== undefined,
      );
    } catch (e) {
      assert.equal(e.code, "capacity");
    }
    assert.equal(p.closed, true);
  }
  const p = duplex([join(info(), exg())]),
    c = await connectMentalabNative(options(p));
  await tick();
  const report = await c.close();
  assert.ok(report.discardedPackets >= 1);
  assert.ok(report.discardedRetainedBytes > 0);
  assert.equal(c.stats().queuedBytes, 0);
});
test("native/raw transports use the same shared byte lease;failed borrowing does not close the active owner", async () => {
  const p = duplex(),
    passive = await connectMentalabWire({
      ...config,
      source,
      openPort: () => p,
    });
  await assert.rejects(connectMentalabNative(options(p)), code("ownership"));
  assert.equal(p.closed, false);
  assert.equal(passive.runIo, undefined);
  await passive.close();
});
test("in-flight native writes quarantine an abandoned host port even if its close claims success", async () => {
  let closed = false,
    waiting,
    release;
  const p = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    queue: [info()],
    async read() {
      if (this.queue.length)
        return { bytes: this.queue.shift(), receivedTimeMs: 1 };
      return new Promise((resolve, reject) => (waiting = { resolve, reject }));
    },
    async write() {
      return new Promise((r) => (release = r));
    },
    async close() {
      closed = true;
      waiting?.reject(Error("closed"));
      return { forced: false };
    },
    revive() {
      closed = false;
    },
  };
  const c = await connectMentalabNative(
      options(p, { controls: ["samplingRate"], closeTimeoutMs: 15 }),
    ),
    command = c.setSamplingRate(500),
    failure = assert.rejects(command, code("closed"));
  await tick();
  const report = await c.close();
  await failure;
  assert.equal(report.forced, true);
  p.revive();
  await assert.rejects(
    connectMentalabWire({
      ...config,
      source,
      openPort: () => p,
      closeTimeoutMs: 10,
    }),
    code("ownership"),
  );
  release();
  await tick();
  p.revive();
  await assert.rejects(
    connectMentalabWire({
      ...config,
      source,
      openPort: () => p,
      closeTimeoutMs: 10,
    }),
    code("ownership"),
  );
});
test("selected GATT uses public service/notify/write characteristics with fragmented notifications and no startup setting writes", async () => {
  const f = bleDevice(),
    o = {
      ...options(null, { controls: ["samplingRate"] }),
      transport: {
        kind: "bluetooth",
        device: f.device,
        expectedDeviceId: f.device.id,
      },
    },
    c = await connectMentalabNative(o);
  assert.equal(f.connects, 1);
  assert.equal(f.writes.length, 0);
  assert.equal((await c.read()).packet.kind, "info");
  const r = await c.setSamplingRate(500);
  assert.equal(r.status.data.status, 7);
  assert.equal(f.writes.length, 1);
  assert.equal(c.metadata().acquisition, "bluetooth");
  assert.equal((await c.close()).forced, false);
  assert.equal(f.device.gatt.connected, false);
  const request = mentalabBluetoothRequest();
  request.optionalServices[0] = "changed";
  assert.equal(
    mentalabBluetoothRequest().optionalServices[0],
    "fffe0001-b5a3-f393-e0a9-e50e24dcca9e",
  );
});
test("selected USB opens115200/8N1,stops/drains/starts and records a transport-only stop during cleanup", async () => {
  const f = usbPort(),
    c = await connectMentalabNative({
      ...options(null, {
        timeoutMs: 3000,
        closeTimeoutMs: 500,
        controls: ["samplingRate"],
      }),
      transport: { kind: "usb", port: f.native },
    });
  assert.equal(f.opens, 1);
  assert.deepEqual(f.configuration, {
    baudRate: 115200,
    dataBits: 8,
    stopBits: 1,
    parity: "none",
    flowControl: "none",
  });
  assert.deepEqual(
    f.writes.slice(0, 2).map((b) => b[0]),
    [0xe5, 0xe4],
  );
  const prep = c.metadata().native.usbPreparation;
  assert.equal(prep.stopWriteCompleted, true);
  assert.equal(prep.startWriteCompleted, true);
  assert.ok(prep.discardedBytes >= 5);
  assert.equal(prep.deviceStoppedConfirmed, false);
  await c.setSamplingRate(1000);
  const report = await c.close();
  assert.equal(report.forced, false);
  assert.equal(report.usbStopWriteCompleted, true);
  assert.equal(report.nativeAcquisitionStopped, false);
  assert.equal(f.writes.at(-1)[0], 0xe5);
  assert.equal(f.closes, 1);
  const wrong = usbPort({ product: 123 });
  await assert.rejects(
    connectMentalabNative({
      ...options(null),
      transport: { kind: "usb", port: wrong.native },
    }),
    code("ownership"),
  );
  assert.equal(wrong.opens, 0);
  assert.equal(mentalabUsbRequest().filters[0].usbProductId, 0x5740);
});
test("common native getters reuse the packet projection and preserve the granted concrete native API", async () => {
  const p = responding([join(info(), exg())]),
    d = mentalabNativeDevice(
      { exgPacketId: 151, eeg: [0, 7] },
      options(p, { controls: ["samplingRate"] }),
    ),
    board = createHealthApi({ board: d }).device("board");
  await board.start({});
  const r = await board.getEeg();
  assert.equal(r.status, "ok");
  assert.equal(r.data.eeg.channels[0], r.raw.packet.data.microvolts[0]);
  assert.equal(r.raw.native.protocol, "ble");
  assert.equal(
    (await board.api.connection().setSamplingRate(500)).applied,
    "not-established",
  );
  await board.disconnect();
  assert.equal(d.api.lastCloseResult.nativeAcquisitionStopped, false);
});
test("abort and startup deadlines release late ports;close wakes an empty packet reader without a background retry", async () => {
  const controller = new AbortController(),
    p = duplex(),
    c = await connectMentalabNative(options(p, { signal: controller.signal }));
  await c.read();
  const read = c.read(),
    failure = assert.rejects(read, code("aborted"));
  controller.abort();
  await failure;
  assert.equal((await c.close()).failure.code, "aborted");
  assert.equal(p.closed, true);
  const empty = duplex([]);
  await assert.rejects(
    connectMentalabNative(options(empty, { timeoutMs: 15 })),
    code("deadline"),
  );
  assert.equal(empty.closed, true);
  let grant;
  const late = duplex(),
    opening = connectMentalabNative(
      options(null, {
        transport: {
          kind: "host",
          protocol: "ble",
          openPort: () => new Promise((r) => (grant = r)),
        },
        timeoutMs: 10,
        closeTimeoutMs: 10,
      }),
    );
  await assert.rejects(opening, code("deadline"));
  grant(late);
  await tick();
  assert.equal(late.closed, true);
});
