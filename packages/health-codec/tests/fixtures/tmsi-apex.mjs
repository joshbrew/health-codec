import { readFileSync } from "node:fs";
const schema = JSON.parse(
  readFileSync(
    new URL(
      "../../../health-codec-node/src/integrations/tmsi/apex/abi.json",
      import.meta.url,
    ),
    "utf8",
  ),
);
export const source = {
  targetUserId: "owner",
  connectionId: "apex",
  deviceId: "selected",
  transport: "native",
};
export const structure = (name) =>
  Object.fromEntries(
    schema.structures[name].fields.map(([k, t]) => [
      k,
      Array.isArray(t)
        ? new Uint8Array(t[1])
        : t in schema.structures
          ? structure(t)
          : 0,
    ]),
  );
export function metadata(mode = "signal") {
  const channels = [8, 3, 12, 15].map((ChanIdx, i) => {
    const c = {
      ...structure("TMSiChannelMetadata"),
      ChanIdx,
      ChannelType: [1, 2, 5, 6][i],
      ChanDivider: i === 1 ? -1 : 0,
      Unitconva: 1.25,
      Unitconvb: -0,
    };
    c.UnitName.set(new TextEncoder().encode("V"));
    return c;
  });
  return {
    profile: "tmsi-apex-python-interface-5.3.0.0-c",
    source: { ...source },
    mode,
    descriptor: {
      info: {
        ...structure("TMSiDevInfoReport"),
        SerialNumber: 7,
        NrOfChannels: 4,
        NrOfImpChannels: 2,
        NrOfCyclingStates: 1,
      },
      configuration: structure("TMSiDevSamplingCfg"),
      header: {
        ...structure("TMSiSampleMetadataHeader"),
        BaseFS: 1000,
        NrOfChannels: 4,
        NrOfCyclingStates: 1,
      },
      channels,
      cyclingStates: [structure("TMSiCyclingStateMetadata")],
      references: [],
      impedanceChannels: [8, 3].map((ChanIdx) => ({
        ...structure("TMSiImpedanceMetadata"),
        ChanIdx,
      })),
    },
  };
}
export function chunk(extra = {}) {
  return {
    source: { ...source },
    sequence: 0,
    receivedTimeNs: 10n,
    sampleCount: 2,
    mode: "signal",
    dataType: 1,
    samples: new Float32Array(
      Uint32Array.of(
        0x80000000,
        0x7fc12345,
        0xffffffff,
        0xffffffff,
        0x3fa00000,
        1,
        0,
        0x1000001,
      ).buffer,
    ),
    ...extra,
  };
}
export function impedance(extra = {}) {
  const packedRecords = new Uint8Array(24),
    v = new DataView(packedRecords.buffer);
  [
    [3, -32768, 32767],
    [8, -2, 3],
    [65535, 7, -9],
    [3, 1, -1],
  ].forEach(([id, re, im], i) => {
    v.setUint16(i * 6, id, true);
    v.setInt16(i * 6 + 2, re, true);
    v.setInt16(i * 6 + 4, im, true);
  });
  return {
    source: { ...source },
    sequence: 0,
    receivedTimeNs: 10n,
    sampleCount: 2,
    mode: "impedance",
    recordsPerSet: 2,
    packedRecords,
    ...extra,
  };
}
export function connection(m = metadata()) {
  let used = false,
    closed = false;
  return {
    source,
    ready: Promise.resolve({ metadata: m }),
    get closed() {
      return closed;
    },
    async read() {
      if (used) return null;
      used = true;
      return m.mode === "signal" ? chunk() : impedance();
    },
    async close() {
      closed = true;
    },
  };
}
