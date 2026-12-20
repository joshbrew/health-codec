import {
  openTmsiApex,
  pairTmsiApex,
  type TmsiApexRuntimeOptions,
  type TmsiApexDeviceSelection,
  type TmsiApexDownloadOptions,
  type TmsiApexPairingOptions,
} from "health-codec-node/tmsi/apex";
declare const options: TmsiApexRuntimeOptions & TmsiApexDeviceSelection,
  download: TmsiApexDownloadOptions,
  pair: TmsiApexPairingOptions;
async function hints() {
  const c = openTmsiApex(options),
    d = await c.getConfiguration();
  await c.setConfiguration({ ...d.configuration, BaseSampleRate: 1024 });
  const cfg = await c.getRecordingConfiguration();
  const year: number = cfg.StartTime.Year;
  const bytes: Uint8Array = cfg.UserString1;
  const file = await c.inspectRecording(1);
  const coefficient: number = file.channels[0].Unitconva;
  const r = await c.startRecordingDownload(download);
  const requestCounter: number = r.request.StartCounter;
  const raw = await c.readRecording();
  if (raw) {
    const tag: 3 = raw.dataType;
    const data: Float32Array = raw.samples;
    void [tag, data];
  }
  const event = await c.getEvent();
  if (event.nativeStatus === 0) {
    const id: number = event.event.TMSiDeviceID;
    void id;
  } else {
    const empty: null = event.event;
    void empty;
  }
  await pairTmsiApex(pair);
  // @ts-expect-error Complete native sampling config required.
  await c.setConfiguration({ BaseSampleRate: 1024 });
  // @ts-expect-error Idle owner has no live getter.
  await c.getEeg();
  await c.startRecordingDownload({
    fileId: 1,
    numberOfSamples: 2,
    // @ts-expect-error Stored layout comes from native file metadata,not user channels.
    channelIndices: [0],
  });
  // @ts-expect-error Pairing requires explicit Bluetooth dongle identity.
  await pairTmsiApex({
    pythonExecutable: "python",
    libraryPath: "lib",
    librarySha256: "hash",
    deviceId: 1,
    expectedSerial: 7,
  });
  void [year, bytes, coefficient, requestCounter];
}
void hints;
