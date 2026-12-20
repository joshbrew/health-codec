/** Original generated words/header;no participant data or vendor code. */
export const source = {
  targetUserId: "fixture-owner",
  connectionId: "nedf-test",
  deviceId: "board",
  transport: "file",
};
export function fixture({
  version = "1.4",
  samples = 12,
  channels = 3,
  motion = version === "1.4",
  stimulation = version === "1.4",
  transformXml = (x) => x,
} = {}) {
  const labels = Array.from({ length: channels }, (_, i) =>
      i === 1 ? "C3" : `C${i + 3}`,
    ),
    eegFields = `<TotalNumberOfChannels>${channels}</TotalNumberOfChannels><EEGSamplingRate>500</EEGSamplingRate><NumberOfRecordsOfEEG>${samples}</NumberOfRecordsOfEEG><EEGMontage>${labels
      .map((label, i) => `<Channel${i + 1}>${label}</Channel${i + 1}>`)
      .reverse()
      .join(
        "",
      )}</EEGMontage><EEGUnits>nV</EEGUnits><LineFilterStatus>OFF</LineFilterStatus>`;
  const xml = transformXml(
    `<NEDF source="original"><NEDFversion>${version}</NEDFversion>${version === "1.4" ? `<EEGSettings>${eegFields}</EEGSettings><StepDetails><StartDate_firstEEGTimestamp>001724760000000</StartDate_firstEEGTimestamp><DeviceClass>STARSTIM</DeviceClass><DeviceID>fixture</DeviceID><FirmwareVersion>original</FirmwareVersion></StepDetails><AccelerometerData>${motion ? "ON" : "OFF"}</AccelerometerData><NumberOfChannelsOfAccelerometer>3</NumberOfChannelsOfAccelerometer>${stimulation ? `<STIMSettings><TotalNumberOfChannels>${channels}</TotalNumberOfChannels><NumberOfRecordsOfStimulation>${samples * 2}</NumberOfRecordsOfStimulation><StimulationSamplingRate>1000</StimulationSamplingRate><UnknownStim>keep</UnknownStim></STIMSettings>` : ""}` : `${eegFields}<StartDateEEG>-0001</StartDateEEG>`}<AdditionalChannelStatus>OFF</AdditionalChannelStatus><Custom><Note>keep &amp; decode</Note><Note>second</Note></Custom></NEDF>`,
  );
  const header = new Uint8Array(10240);
  const encoded = new TextEncoder().encode(xml);
  if (encoded.length >= header.length) throw Error("fixture header too large");
  header.set(encoded);
  const rowBytes = channels * (stimulation ? 9 : 3) + 4,
    body = new Uint8Array(
      samples * rowBytes + (motion ? Math.ceil(samples / 5) * 6 : 0),
    ),
    view = new DataView(body.buffer);
  let at = 0;
  const eeg = Array.from({ length: channels }, () => []),
    stim = Array.from({ length: channels }, () => []),
    acc = Array.from({ length: 3 }, () => []),
    markers = [];
  const put24 = (n) => {
    const u = n < 0 ? n + 16777216 : n;
    body[at++] = u >>> 16;
    body[at++] = (u >>> 8) & 255;
    body[at++] = u & 255;
  };
  const words = [-8388608, 8388607, -1, 0, 1, -1234567, 456789];
  const triggerWords = [0, 4294967295, 2147483648, 16777217, 9, 9];
  for (let i = 0; i < samples; i++) {
    if (motion && i % 5 === 0)
      for (let j = 0; j < 3; j++) {
        const n = [-32768, 32767, -1, 0, 100][(i / 5 + j) % 5];
        view.setInt16(at, n, false);
        at += 2;
        acc[j].push(n);
      }
    for (let j = 0; j < channels; j++) {
      const n = words[(i + j) % words.length];
      eeg[j].push(n);
      put24(n);
    }
    if (stimulation)
      for (let sub = 0; sub < 2; sub++)
        for (let j = 0; j < channels; j++) {
          const n = words[(i + sub + j + 2) % words.length];
          stim[j].push(n);
          put24(n);
        }
    const marker = triggerWords[i % triggerWords.length];
    view.setUint32(at, marker, false);
    at += 4;
    markers.push(marker);
  }
  if (at !== body.length) throw Error("fixture framing");
  const bytes = new Uint8Array(header.length + body.length);
  bytes.set(header);
  bytes.set(body, header.length);
  return {
    bytes,
    header,
    xml,
    labels,
    eeg,
    stim,
    acc,
    markers,
    samples,
    channels,
    motion,
    stimulation,
    version,
  };
}
