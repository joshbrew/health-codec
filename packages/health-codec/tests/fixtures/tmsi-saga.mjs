import { readFileSync } from "node:fs";
const { structures: sagaStructures } = JSON.parse(
  readFileSync(
    new URL(
      "../../../health-codec-node/src/integrations/tmsi/saga/abi.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
export const source = {
  targetUserId: "owner",
  connectionId: "saga-c",
  deviceId: "selected",
  transport: "native",
};
export function structure(name) {
  return Object.fromEntries(
    sagaStructures[name].fields.map(([k, t]) => [
      k,
      Array.isArray(t)
        ? new Uint8Array(t[1])
        : t in sagaStructures
          ? structure(t)
          : 0,
    ]),
  );
}
export function metadata() {
  const status = {
      ...structure("TMSiDevStatReport"),
      DRSerialNr: 7,
      DSSerialNr: 9,
      NrOfChannels: 5,
      NrOfBatteries: 2,
    },
    configuration = {
      ...structure("TMSiDevGetConfig"),
      DRSerialNumber: 7,
      NrOfChannels: 5,
      BaseSampleRateHz: 4000,
    };
  const channels = Array.from({ length: 5 }, (_, i) => {
    const c = {
      ...structure("TMSiDevChDesc"),
      ChannelType: [1, 2, 5, 6, 3][i],
      ChanDivider: [0, 1, 0, 0, -1][i],
      ImpDivider: [0, -1, 0, 0, -1][i],
      ChannelFormat: i > 1 ? 32 : 0x110,
    };
    c.UnitName.set(new TextEncoder().encode("V"));
    c.AltChanName.set(new TextEncoder().encode("CH" + i));
    return c;
  });
  return {
    profile: "tmsi-saga-python-interface-5.3.0.0-c",
    source: { ...source },
    mode: "signal",
    descriptor: { status, configuration, channels },
    activeChannelIndices: [0, 1, 2, 3],
  };
}
export function chunk(extra = {}) {
  const words = Uint32Array.of(
    0x80000000,
    0x7fc12345,
    0x800000ff,
    0xffffffff,
    0x3fa00000,
    1,
    0,
    0x1000001,
  );
  return {
    source: { ...source },
    sequence: 0,
    receivedTimeNs: 1234567890123456789n,
    sampleCount: 2,
    dataType: 1,
    samples: new Float32Array(words.buffer),
    ...extra,
  };
}
export function connection(meta = metadata(), parts = [chunk()]) {
  let closed = false,
    closes = 0;
  return {
    source: meta.source,
    ready: Promise.resolve({ metadata: meta }),
    get closed() {
      return closed;
    },
    get closes() {
      return closes;
    },
    async read() {
      return parts.shift() ?? null;
    },
    async close() {
      closes++;
      closed = true;
      return { forced: false };
    },
  };
}
