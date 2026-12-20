/** Portable synthetic Web Serial proof, executable in an installed package or browser worker. */
export async function proveActiveDatex(load) {
  const {
      openDatexSession,
      datexDevice,
      encodeDatexPhysiologyRequest,
      frameDatexRecord,
      decodeDatexRequest,
      createDatexFramer,
    } = await load("clinical/datex"),
    { openSerialBytePort } = await load("local/serial-port"),
    { createHealthApi } = await load("api");
  const check = (ok, label) => {
      if (!ok) throw Error(label);
    },
    profile = "datex-dri-40byte",
    writes = [];
  // Construct a native PLETH response independently from the coordinator.
  const bytes = new Uint8Array(54),
    v = new DataView(bytes.buffer);
  v.setUint16(0, 54, true);
  bytes[3] = 10;
  v.setUint16(4, 0x8123, true);
  v.setUint32(6, 0xfedcba98, true);
  v.setInt16(14, 1, true);
  bytes[18] = 8;
  bytes[21] = 255;
  v.setUint16(40, 4, true);
  [1, -2, 125, 126].forEach((n, i) => v.setInt16(46 + 2 * i, n, true));
  let settings,
    nativeCloses = 0,
    controller,
    readable,
    writable;
  const native = {
    get readable() {
      return readable ?? null;
    },
    get writable() {
      return writable ?? null;
    },
    async open(o) {
      settings = o;
      readable = new ReadableStream({
        start(c) {
          controller = c;
        },
      });
      writable = new WritableStream({
        write(b) {
          writes.push(b.slice());
        },
      });
    },
    async close() {
      nativeCloses++;
      readable = writable = undefined;
    },
  };
  const startup = [
      {
        kind: "waveform",
        driLevel: 9,
        requestType: 0,
        waveformIds: [8],
        sampleRatesHz: [100],
      },
    ],
    shutdown = [
      { kind: "waveform", driLevel: 9, requestType: 1, waveformIds: [0] },
    ];
  const api = createHealthApi({
    monitor: datexDevice(
      { profile: true, ppg: { kind: "waveform", names: ["PLETH"] } },
      {
        connect: (_input, signal) =>
          openDatexSession({
            profile,
            mode: "active-host-reviewed-requests",
            source: {
              targetUserId: "owner",
              connectionId: "c",
              deviceId: "monitor",
              transport: "serial",
            },
            startup,
            shutdown,
            expectedDriLevels: [10],
            expectedPlugIds: [0x8123],
            signal,
            timeoutMs: 1000,
            closeTimeoutMs: 300,
            openPort: (ctx) =>
              openSerialBytePort(native, {
                ...ctx.settings,
                signal: ctx.signal,
                timeoutMs: ctx.timeoutMs,
                closeTimeoutMs: ctx.closeTimeoutMs,
                clock: () => 12345,
              }),
          }),
      },
    ),
  });
  const d = await api.start("monitor", {});
  try {
    check(
      writes.length === 1 && d.api.connection().stats().frames === 0,
      "startup demand",
    );
    check(
      settings.baudRate === 19200 &&
        settings.parity === "even" &&
        settings.flowControl === "hardware",
      "UART settings",
    );
    check(
      (await d.getProfile()).data.profile.readiness === "host-writes-completed",
      "readiness",
    );
    controller.enqueue(frameDatexRecord(bytes, { profile }).serial);
    const r = await d.getPpg();
    check(r.status === "ok", "native response");
    check(
      r.raw.receivedPacketIndex === 0 &&
        r.raw.receivedTimeMs === 12345 &&
        r.raw.frame.record.header.timeSeconds === 0xfedcba98,
      "clock/order",
    );
    check(
      r.data.ppg.records[0].value.samples instanceof Int16Array &&
        r.data.ppg.records[0].value.samples[1] === -2,
      "native words",
    );
    check(
      r.data.ppg.records[0].value === r.raw.frame.record.subrecords[0],
      "native reference",
    );
    await api.close();
    const receipt = d.api.lastCloseResult;
    check(
      receipt.stopWritesCompleted === 1 &&
        !receipt.forced &&
        !receipt.nativeRequestAcknowledged &&
        !receipt.nativeAcquisitionStopped,
      "close report",
    );
    check(nativeCloses === 1 && writes.length === 2, "stop order");
    const stop = decodeDatexRequest(
      createDatexFramer({ profile }).push(writes[1])[0].record.raw,
      { profile },
    );
    check(stop.requestType === 1, "stop bytes");
    // Low-level request encoders remain independently available without acquiring another port.
    check(
      encodeDatexPhysiologyRequest({
        profile,
        driLevel: 9,
        recordType: 1,
        intervalSeconds: 5,
        classMask: 14,
      }).record.length === 49,
      "native escape hatch",
    );
    return {
      activeStartupAndStop: true,
      actualWebStreams: true,
      simulatedWebSerial: true,
      exactUartSettings: true,
      oneDemandCursor: true,
      typedNativeReferenceGraph: true,
      hostReceiptOnly: true,
      cleanClose: true,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
    };
  } finally {
    await api.close();
  }
}
