export const source = () => ({
  targetUserId: "fixture-owner",
  connectionId: "record-owner",
  deviceId: "selected-document",
  transport: "labchart-com",
});
export const document = () => ({
  FullName: "C:\\fixture\\capture.adicht",
  Name: "capture.adicht",
  NumberOfChannels: 2,
  NumberOfRecords: 1,
  IsSampling: false,
});
export function reading() {
  return {
    kind: "waveform",
    source: source(),
    documentBefore: document(),
    documentAfter: document(),
    recordNumber: 1,
    startTick: 1,
    tickCount: 4,
    secondsPerTick: 0.001,
    mode: "record-snapshot",
    done: true,
    channels: [1, 2].map((channelNumber) => {
      const result =
        channelNumber === 1 ? [-0, NaN, Infinity] : [201, 202, 203];
      return {
        channelNumber,
        values: new Float64Array(result),
        raw: {
          request: {
            dataType: 0,
            channelNumber,
            recordNumber: 1,
            startTick: 1,
            tickCount: 4,
          },
          result,
        },
      };
    }),
  };
}
export const events = () => ({
  kind: "events",
  source: source(),
  enabled: true,
  events: [
    { name: "OnNewSamples", sequence: 1, args: [4] },
    { name: "OnCommentAdded", sequence: 2, args: ["native note", -1, 0, 3] },
    { name: "OnFinishSampling", sequence: 3, args: [] },
  ],
});
export class Connection {
  closed = false;
  calls = 0;
  async read() {
    this.calls++;
    return reading();
  }
  async getEvents() {
    return events();
  }
  async inspect() {
    return document();
  }
  async getRecordLength() {
    return 4;
  }
  async getRecordSecsPerTick() {
    return 0.001;
  }
  async getChannelData() {
    return reading().channels[0].raw;
  }
  async customNativeLog() {
    return { retained: true };
  }
  close() {
    this.closed = true;
    return { forced: false };
  }
}
