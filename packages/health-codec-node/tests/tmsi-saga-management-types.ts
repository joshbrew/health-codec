import {
  openTmsiSaga,
  type TmsiSagaRuntimeOptions,
  type TmsiSagaSelection,
  type TmsiSagaConfigurationWrite,
  type TmsiSagaDownloadOptions,
} from "health-codec-node/tmsi/saga";
declare const options: TmsiSagaRuntimeOptions & TmsiSagaSelection,
  write: TmsiSagaConfigurationWrite,
  download: TmsiSagaDownloadOptions;
async function hints() {
  const c = openTmsiSaga(options);
  const list = await c.getRecordings();
  const year: number = list.recordings[0].StartTime.Year;
  const pin: Uint8Array = (await c.setConfiguration(write)).requested
    .configuration.PinKey;
  const r = await c.getRecordingConfiguration();
  const clock: number = r.StartTime.Month;
  await c.setRecordingConfiguration(r);
  const info = await c.startRecordingDownload(download);
  const id: number = info.metadata.RecFileID;
  const raw = await c.readRecording();
  if (raw) {
    const tag: 3 = raw.dataType;
    const words: Float32Array = raw.samples;
    void [tag, words];
  }
  // @ts-expect-error Idle sessions have no live getter.
  await c.getEeg();
  // @ts-expect-error Recorded layout must explicitly disclose host provenance and delivery limit.
  await c.startRecordingDownload({ fileId: 1, channelIndices: [0, 1] });
  // @ts-expect-error Nested native clocks have concrete fields.
  r.StartTime.timezone;
  void [year, pin, clock, id];
}
void hints;
