import { fixture, profile, alertFixture } from "./fixtures/a-series.mjs";
export async function proveAseries(load, loadApi) {
  const {
      mindrayAseriesCrc,
      encodeMindrayAseriesSerial,
      decodeMindrayAseriesSerial,
      createMindrayAseriesSerialDecoder,
      parseMindrayAseriesObservations,
      mindrayAseriesWaveformValues,
      parseMindrayAseriesAlerts,
      findMindrayAseriesTerms,
      mindrayAseriesCatalog,
      mindrayAseriesDevice,
      mindrayAseriesSerialDevice,
    } = await load(),
    options = { profile: "a-series-dsp-03.03.00" },
    payload = new TextEncoder().encode(
      "MSH|^~\\&|SYNTHETIC|||70||2.6\rPID|SYNTHETIC\r",
    ),
    encoded = encodeMindrayAseriesSerial(payload, options),
    decoder = createMindrayAseriesSerialDecoder(options),
    frames = [];
  if (mindrayAseriesCrc(new TextEncoder().encode("123456789")) !== 0x2189)
    throw Error("Wrong CRC seed/complement");
  for (const b of encoded.raw)
    frames.push(...decoder.push(Uint8Array.of(b)).frames);
  if (
    frames.length !== 1 ||
    frames[0].payload.some((v, i) => v !== payload[i]) ||
    frames[0].raw.buffer !== frames[0].payload.buffer ||
    decoder.finish().status !== "ok"
  )
    throw Error("Native frame lost");
  const raw = encoded.raw.slice();
  raw[2] ^= 1;
  if (createMindrayAseriesSerialDecoder(options).push(raw).error !== "checksum")
    throw Error("CRC corruption accepted");
  if (
    decodeMindrayAseriesSerial(encoded.raw, options).checksum !==
    encoded.checksum
  )
    throw Error("Direct decode mismatch");
  const input = fixture(),
    report = parseMindrayAseriesObservations(input, { profile }),
    wave = report.waveforms[0],
    scaled = mindrayAseriesWaveformValues(wave);
  input.fill(0);
  if (
    !report.observations[1].quality.standardInvalidTuple ||
    report.message.raw[0] !== 77 ||
    wave.sampleRate.value !== "100" ||
    wave.events.length !== 1 ||
    scaled[2].kind !== "invalid" ||
    scaled[3].value.numerator !== 9007199254740993n ||
    scaled[3].value.denominator !== 100n
  )
    throw Error("A-Series observation/waveform semantics lost");
  const alerts = parseMindrayAseriesAlerts(alertFixture(), options),
    alert = alerts.alerts[0];
  if (
    alerts.patientSegmentIndex !== null ||
    alert.threshold !== "high" ||
    alert.inactivation.value.length !== 3 ||
    alerts.orders[0].parentAlert.value.entityIdentifier.value !== "77" ||
    mindrayAseriesCatalog.length !== 286 ||
    findMindrayAseriesTerms({
      kind: "alert-event",
      identifier: "30714",
      path: "1.14.0.30714",
    }).length !== 2
  )
    throw Error("A-Series alert/catalog semantics lost");
  if (!loadApi) throw Error("Common API loader required");
  const { createHealthApi, consumeHealthStream } = await loadApi();
  let pulls = 0,
    closes = 0;
  const native = {
    closed: false,
    async read() {
      pulls++;
      return pulls === 1
        ? { done: false, report, native: { hostReceipt: 1 } }
        : { done: true, report: null, native: null };
    },
    async close() {
      this.closed = true;
      closes++;
      return { forced: false };
    },
  };
  const handle = await createHealthApi({
    feed: mindrayAseriesDevice({ connect: () => native }),
  }).start("feed", {});
  const first = await handle.getEvents();
  if (
    first.status !== "ok" ||
    first.raw.report !== report ||
    handle.api.connection() !== native
  )
    throw Error("Common feed identity lost");
  await consumeHealthStream(handle.stream("events"), async (value) => {
    if (!value.data.events.done) throw Error("EOF lost");
  });
  if (pulls !== 2 || closes !== 0)
    throw Error("Unexpected prefetch/EOF polling");
  await handle.disconnect();
  if (closes !== 1 || handle.api.lastCloseResult.forced)
    throw Error("Common close receipt lost");
  let serialReads = 0,
    serialWrites = 0;
  const serialPort = {
    ready: Promise.resolve(),
    closed: false,
    async read() {
      serialReads++;
      return {
        bytes: Uint8Array.from([...encoded.raw, ...encoded.raw]),
        receivedTimeMs: 123,
      };
    },
    async write() {
      serialWrites++;
    },
    async close() {
      this.closed = true;
      return { forced: false };
    },
  };
  const serial = await createHealthApi({
    feed: mindrayAseriesSerialDevice(),
  }).start("feed", {
    profile,
    mode: "passive-authorized-serial",
    source: {
      targetUserId: "synthetic-owner",
      connectionId: "proof",
      deviceId: "a-series",
      transport: "serial",
    },
    openPort: () => serialPort,
  });
  await consumeHealthStream(serial.stream("events"), async (value) => {
    if (
      value.status !== "ok" ||
      value.raw.report.kind !== "serial" ||
      value.raw.native.receivedTimeMs !== 123
    )
      throw Error("Serial source receipt lost");
    return false;
  });
  const second = await serial.getEvents();
  if (
    second.status !== "ok" ||
    second.raw.native.receivedPacketIndex !== 1 ||
    serialReads !== 1 ||
    serialWrites !== 0
  )
    throw Error("Serial prefetch/queue semantics lost");
  await serial.disconnect();
  if (
    serial.api.lastCloseResult.forced ||
    serial.api.lastCloseResult.nativeAcquisitionStopped
  )
    throw Error("Serial cleanup lost");
  return {
    serialFeed: {
      commonEvents: true,
      opaquePayload: true,
      coalescedSingleRead: true,
      awaitedCallback: true,
      zeroWrites: true,
      cleanupReceipt: true,
      physicalHardware: false,
    },
    common: {
      singleCursor: true,
      explicitEof: true,
      rawIdentity: true,
      awaitedCallback: true,
      closeReceipt: true,
      backendOpened: false,
    },
    alerts: {
      nativeR40: true,
      optionalPatient: true,
      repeatedStates: true,
      nativeCorrelation: true,
      catalogTerms: 286,
      ambiguousCandidates: true,
    },
    explicitProfile: true,
    zeroSeededCrc: true,
    serialCrcSuffix: true,
    oneByteChunks: true,
    ownedNativeViews: true,
    corruptionRejected: true,
    deviceOpened: false,
    physicalHardware: false,
    optionalBackendsInstalled: 0,
    observations: {
      ethernetNative: true,
      blankInvalidPreserved: true,
      codeZeroMetadata: true,
      exactAmplitude: true,
      rawByteOwnership: true,
    },
  };
}
