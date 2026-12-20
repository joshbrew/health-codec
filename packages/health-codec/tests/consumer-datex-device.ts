import { createHealthApi } from "health-codec/api";
import {
  datexDevice,
  openDatexFeed,
  type DatexFeedOptions,
  type DatexSession,
  type DatexReading,
  openDatexSession,
  type DatexActiveOptions,
  type DatexActiveSession,
  DatexStartupError,
} from "health-codec/clinical/datex";
declare const openPort: DatexFeedOptions["openPort"];
const definition = datexDevice(
  {
    heartRate: {
      kind: "numeric",
      class: "basic",
      group: "ecg",
      fields: ["hr"],
    },
    ppg: { kind: "waveform", names: ["PLETH"] },
    eeg: { kind: "physiology", classes: ["ext2"] },
    profile: true,
  },
  {
    connect: (_input: { hostPort: string }, signal) =>
      openDatexFeed({
        profile: "datex-dri-40byte",
        mode: "passive-authorized-serial",
        source: {
          targetUserId: "owner",
          connectionId: "c",
          deviceId: "d",
          transport: "serial",
        },
        openPort,
        signal,
      }),
  },
);
const api = createHealthApi({ monitor: definition });
async function hints() {
  const d = await api.start("monitor", { hostPort: "selected" }),
    hr = await d.getHeartRate();
  if (hr.status === "ok") {
    const value: number = hr.data.heartRate.records[0].value.values.hr;
    const raw: DatexReading = hr.raw;
    void [value, raw];
    // @ts-expect-error Only the configured fields are projected by this getter.
    hr.data.heartRate.records[0].value.values.imp_rr;
  }
  const ppg = await d.getPpg();
  if (ppg.status === "ok") {
    const samples: Int16Array = ppg.data.ppg.records[0].value.samples;
    void samples;
  }
  const eeg = await d.getEeg();
  if (eeg.status === "ok") {
    const ampl: number =
      eeg.data.eeg.records[0].value.data.eeg.values.channels[0].ampl;
    void ampl;
  }
  await d.disconnect();
  const portClosed: boolean | undefined = d.api.lastCloseResult?.portClosed;
  void portClosed;
}
void hints;
declare const activeOptions: DatexActiveOptions;
const activeDefinition = datexDevice(
  { profile: true, ppg: { kind: "waveform", names: ["PLETH"] } },
  { connect: () => openDatexSession(activeOptions) },
);
const activeNative: DatexActiveSession = activeDefinition.api.connection();
const readiness: "host-writes-completed" = activeNative.metadata().readiness;
activeNative.plan().startup.forEach((command) => {
  if (command.kind === "waveform") {
    const rates: readonly number[] = command.sampleRatesHz;
    void rates;
  }
});
async function activeHints() {
  const report = await activeDefinition.api.connection().close();
  const acknowledged: false = report.nativeRequestAcknowledged;
  const attempted: number = report.stopWritesAttempted;
  const forced: boolean | undefined =
    activeDefinition.api.lastCloseResult?.forced;
  void [acknowledged, attempted, forced];
}
void [activeHints, readiness];
function failedSetupHints(error: unknown) {
  if (error instanceof DatexStartupError) {
    const forced: boolean = error.closeResult.forced;
    const acknowledged: false = error.closeResult.nativeRequestAcknowledged;
    void [forced, acknowledged];
  }
}
void failedSetupHints;
openDatexSession({
  ...activeOptions,
  shutdown: [
    {
      kind: "waveform",
      driLevel: 9,
      waveformIds: [],
      // @ts-expect-error Active shutdown permits stop word 1 only.
      requestType: 0,
    },
  ],
});
openDatexSession({
  ...activeOptions,
  startup: [
    // @ts-expect-error Declared native waveform rates are required for active startup.
    { kind: "waveform", driLevel: 9, waveformIds: [8], requestType: 0 },
  ],
});
declare const native: DatexSession & {
  setHostCallback(callback: (r: DatexReading) => void): void;
};
const concrete = datexDevice({ activity: true }, { connect: () => native });
concrete.api.connection().setHostCallback((reading) => {
  const ticks: number = reading.frame.record.header.timeSeconds;
  void ticks;
});
datexDevice(
  {
    // @ts-expect-error The ext1 group is ecgArrhythmia, not basic ecg.
    heartRate: { kind: "numeric", class: "ext1", group: "ecg", fields: ["hr"] },
  },
  { connect: () => native },
);
datexDevice(
  {
    // @ts-expect-error Channels are not scalar numeric fields.
    eeg: { kind: "numeric", class: "ext2", group: "eeg", fields: ["channels"] },
  },
  { connect: () => native },
);
// @ts-expect-error No alias for native access.
concrete.api.specific;
