import {
  createMindrayAseriesSerialDecoder,
  encodeMindrayAseriesSerial,
  decodeMindrayAseriesSerial,
  mindrayAseriesCrc,
  mindrayAseriesSerialSettings,
  type MindrayAseriesSerialFrame,
  parseMindrayAseriesObservations,
  mindrayAseriesWaveformValues,
  type MindrayAseriesObservationReport,
  type MindrayAseriesWaveformValue,
  parseMindrayAseriesAlerts,
  findMindrayAseriesTerms,
  type MindrayAseriesAlertReport,
  type MindrayAseriesWaveformId,
  type MindrayAseriesSettingId,
  mindrayAseriesDevice,
  selectMindrayAseriesMetrics,
  openMindrayAseriesSerialFeed,
  mindrayAseriesSerialDevice,
  type MindrayAseriesSerialFeedOptions,
} from "health-codec/clinical/mindray-a-series";
const defaults: import("health-codec/local/serial-port").SerialByteOptions = {
  ...mindrayAseriesSerialSettings,
};
void defaults;
const options = { profile: "a-series-dsp-03.03.00" } as const;
declare const bytes: Uint8Array;
const encoded: MindrayAseriesSerialFrame = encodeMindrayAseriesSerial(
  bytes,
  options,
);
const wire: Uint8Array = encoded.raw,
  payload: Uint8Array = encoded.payload,
  checksum: number = encoded.checksum;
const decoder = createMindrayAseriesSerialDecoder({
  ...options,
  maxMessageBytes: 1048576,
  maxFramesPerChunk: 64,
});
const result = decoder.push(wire);
if (result.status === "error") {
  const error: string = result.error;
  void error;
}
for (const f of result.frames) {
  const transport: "serial-crc" = f.transport;
  void transport;
}
void [
  payload,
  checksum,
  mindrayAseriesCrc(bytes),
  decodeMindrayAseriesSerial(wire, options),
  decoder.stats().capacityBytes,
];
// @ts-expect-error Profile is explicit;filename compatibility ranges are not a layout pin.
createMindrayAseriesSerialDecoder({ profile: "03.01-and-later" });
// @ts-expect-error Framing is not a connected device handle or permission to write/start acquisition.
decoder.getRespiration();
// @ts-expect-error Native payload fields are not synthesized by a framing codec.
encoded.heartRate;
const report: MindrayAseriesObservationReport = parseMindrayAseriesObservations(
  bytes,
  options,
);
const deviceBytes: Uint8Array = report.message.raw;
for (const observation of report.observations) {
  const native = observation.value;
  if (native.presence === "value" && native.value.kind === "CNE") {
    const codingSystem = native.value.coded.codingSystem;
    if (codingSystem.presence === "value") {
      const s: string = codingSystem.value;
      void s;
    }
  }
  if (native.presence === "value" && native.value.kind === "SN") {
    const numerator = native.value.number1;
    if (numerator.presence === "value") {
      const decimal: string = numerator.value;
      void decimal;
    }
  }
  const invalid: boolean = observation.quality.invalid;
  void invalid;
}
for (const waveform of report.waveforms) {
  const counts: readonly string[] = waveform.samples;
  const values: readonly MindrayAseriesWaveformValue[] =
    mindrayAseriesWaveformValues(waveform);
  for (const sample of values) {
    if (sample.kind === "sample") {
      const exact: bigint = sample.value.numerator;
      void exact;
    }
    // @ts-expect-error Invalid samples do not have fabricated amplitudes.
    else sample.value;
  }
  void counts;
}
void deviceBytes;
// @ts-expect-error Parsing an observation report does not open a connection or add a fake getter.
report.getRespiration();
// @ts-expect-error Explicit supported encoding only;this pinned guide does not establish Latin1.
parseMindrayAseriesObservations(bytes, { ...options, encoding: "iso-8859-1" });
const alerts: MindrayAseriesAlertReport = parseMindrayAseriesAlerts(
  bytes,
  options,
);
for (const alert of alerts.alerts) {
  if (alert.phase.presence === "value" && alert.phase.value.kind === "known") {
    const phase:
      | "tpoint"
      | "start"
      | "continue"
      | "end"
      | "update"
      | "escalate"
      | "de-escalate"
      | "reset"
      | "inactivation"
      | "acknowledged" = alert.phase.value.value;
    void phase;
  }
  if (alert.source?.value.presence === "value")
    for (const repetition of alert.source.value.value) {
      if (repetition.presence === "value" && repetition.value.kind === "NM") {
        const decimal: string = repetition.value.decimal;
        void decimal;
      }
    }
  if (
    alert.limits.presence === "value" &&
    alert.limits.value.kind === "upper"
  ) {
    const high: string = alert.limits.value.high;
    void high;
  }
  // @ts-expect-error Missing optional facets are not defaulted to a native state string.
  const state: string = alert.state;
}
for (const term of findMindrayAseriesTerms({ kind: "setting" })) {
  const id: MindrayAseriesSettingId = term.identifier;
  const kind: "setting" = term.kind;
  void [id, kind];
}
const airwayPressureWave: MindrayAseriesWaveformId = "151792";
void airwayPressureWave;
// @ts-expect-error The pinned source's plateau measurement is not a waveform id.
const plateau: MindrayAseriesWaveformId = "151784";
// @ts-expect-error Catalog lookup has a finite audited category vocabulary.
findMindrayAseriesTerms({ kind: "guessed-device" });
const definition = mindrayAseriesDevice({
  connect: async (_input: { selected: string }) => ({
    closed: false,
    read: async () => ({ done: true as const, report: null, native: null }),
    close: async () => ({ forced: false, hostReceipt: "closed" as const }),
    api: { nativeMethod: () => 42 },
  }),
});
const nativeNumber: number = definition.api.connection().api.nativeMethod();
const closeReceipt: "closed" | undefined =
  definition.api.lastCloseResult?.hostReceipt;
void [nativeNumber, closeReceipt];
declare const reading: import("health-codec/clinical/mindray-a-series").MindrayAseriesReading;
const selected = selectMindrayAseriesMetrics(reading, ["pressure", "weight"]);
void selected.pressure.observations;
// @ts-expect-error Only requested metrics are in the explicit selection.
selected.respiration;
declare const serialOptions: MindrayAseriesSerialFeedOptions<
  import("health-codec/local/serial-port").SerialBytePort
>;
async function serialHints() {
  const session = await openMindrayAseriesSerialFeed(serialOptions),
    r = await session.read();
  if (!r.done) {
    const kind: "serial" = r.report.kind;
    const payload: Uint8Array = r.report.frame.payload;
    const sourceUser: string = r.native.source.targetUserId;
    void [kind, payload, sourceUser];
    // @ts-expect-error Optimized serial messages do not manufacture Ethernet observations.
    r.report.observations;
  }
  const nativePort: import("health-codec/local/serial-port").SerialBytePort =
    session.api.port();
  void nativePort;
  const receipt = await session.close();
  const stopped: false = receipt.nativeAcquisitionStopped;
  void stopped;
}
const serialDefinition = mindrayAseriesSerialDevice();
void serialDefinition.getEvents;
// @ts-expect-error Serial raw profile advertises only typed event frames.
serialDefinition.getRespiration;
void serialHints;
