/** Portable final native-window proof; all monitor samples/ports are synthetic. */
export async function proveDatexWindow(load) {
  const { openDatexSession, frameDatexRecord } = await load("clinical/datex"),
    check = (ok, label) => {
      if (!ok) throw Error(label);
    },
    profile = "datex-dri-40byte";
  let closed = false,
    index = 0,
    writes = 0,
    reads = 0;
  const port = {
    ready: Promise.resolve(),
    get closed() {
      return closed;
    },
    async read() {
      reads++;
      const b = new Uint8Array(48),
        v = new DataView(b.buffer);
      v.setUint16(0, 48, true);
      b[2] = index & 255;
      b[3] = 10;
      v.setUint16(14, 1, true);
      b[18] = 8;
      b[21] = 255;
      v.setUint32(6, (0xffffff00 + index) >>> 0, true);
      v.setUint16(40, 1, true);
      v.setUint16(42, 0xa55a, true);
      v.setInt16(46, index % 2 ? -32767 : 32767, true);
      index++;
      return {
        bytes: frameDatexRecord(b, { profile }).serial,
        receivedTimeMs: 5000 - index,
      };
    },
    async write() {
      writes++;
    },
    async close() {
      closed = true;
      return { forced: false };
    },
  };
  const c = await openDatexSession({
    profile,
    mode: "active-host-reviewed-requests",
    source: {
      targetUserId: "window-owner",
      connectionId: "window",
      deviceId: "monitor",
      transport: "serial",
    },
    expectedDriLevels: [10],
    startup: [
      {
        kind: "waveform",
        driLevel: 9,
        requestType: 0,
        waveformIds: [8],
        sampleRatesHz: [100],
      },
    ],
    shutdown: [
      { kind: "waveform", driLevel: 9, requestType: 1, waveformIds: [0] },
    ],
    openPort: () => port,
  });
  try {
    check(reads === 0, "idle startup");
    for (let n = 0; n < 1025; n++) {
      const r = await c.read();
      check(
        r.receivedPacketIndex === n &&
          r.frame.record.header.recordNumber === (n & 255) &&
          r.frame.record.header.timeSeconds === (0xffffff00 + n) >>> 0 &&
          r.frame.record.subrecords[0].status === 0xa55a &&
          r.frame.record.subrecords[0].samples[0] === (n % 2 ? -32767 : 32767),
        "raw counter/clock/status window",
      );
      check(c.stats().pendingBytes === 0, "retained partial history");
    }
    const receipt = await c.close();
    check(
      Object.isFrozen(receipt) &&
        !receipt.forced &&
        receipt.stopWritesCompleted === 1 &&
        !receipt.nativeRequestAcknowledged,
      "cleanup",
    );
    check(reads === 1025 && writes === 2, "no polling or retries");
    return {
      nativeWindowRecords: 1025,
      nativeCounterWraps: true,
      unsignedClockWrap: true,
      rawQualityAndWords: true,
      noFrameHistory: true,
      frozenCleanupReceipt: true,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
    };
  } finally {
    await c.close();
  }
}
