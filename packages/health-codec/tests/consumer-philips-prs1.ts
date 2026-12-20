import { createHealthApi } from "../dist/api/index.js";
import {
  openPhilipsPrs1,
  philipsPrs1Device,
  type PhilipsPrs1Selector,
  type PhilipsPrs1Chunk,
  readPhilipsProperties,
  philipsPropertiesDevice,
  createPhilipsCard,
  type PhilipsProperties,
  type PhilipsReportedProperty,
} from "../dist/files/philips-pap.js";
declare const bytes: Uint8Array;
const source = {
  targetUserId: "u",
  connectionId: "file",
  deviceId: "selected-pap",
  transport: "file",
};
const expected = {
  fileVersion: 3,
  headerType: 0,
  family: 0,
  familyVersion: 6,
  extension: 1,
} as const;
const pap = createHealthApi({
  pap: philipsPrs1Device({ source, expected, open: () => ({ input: bytes }) }),
}).device("pap");
await pap.start(undefined);
const reading = await pap.getProfile();
if (reading.status === "ok" && reading.data.profile) {
  const chunk: PhilipsPrs1Chunk<typeof expected> = reading.data.profile;
  const version: 3 = chunk.header.fileVersion,
    family: 0 = chunk.header.family,
    generation: 6 = chunk.header.familyVersion;
  const layout: "normal-v3" = chunk.header.layout;
  const algorithm: "crc32-mpeg2-zero-extended-bytes" =
    chunk.integrity.algorithm;
  const code: number = chunk.header.headerBlock[0].code;
  const raw: Uint8Array = chunk.payload;
  const reportedSeconds: number = chunk.header.timestampSeconds;
  // @ts-expect-error A raw timestamp word is not a repaired UTC Date.
  const time: Date = chunk.header.timestampSeconds;
  // @ts-expect-error Opaque body does not fabricate therapy settings.
  chunk.settings;
  void [
    version,
    family,
    generation,
    layout,
    algorithm,
    code,
    raw,
    reportedSeconds,
    time,
  ];
}
const file = await openPhilipsPrs1(bytes, {
  expected: { fileVersion: 2, headerType: 1 } as const,
});
const chunk = await file.read();
if (chunk) {
  const width: null = chunk.header.interval.signals[0].sampleBitsHint;
  const algorithm: "crc16-kermit" = chunk.integrity.algorithm;
  void [width, algorithm];
}
// @ts-expect-error Only verified native-envelope profile output exists at this stage.
pap.getRespiration();
// @ts-expect-error No inferred sleep measurements.
pap.getSleep();
// @ts-expect-error Canonical native-tools property.
pap.specific;
// @ts-expect-error Only envelope versions2/3 are supported.
const invalid: PhilipsPrs1Selector = { fileVersion: 4 };
void invalid;
file.close();
await pap.disconnect();

const properties = readPhilipsProperties("SN=reported-only\nF=xPAP\nFV=6\n");
const serial: PhilipsReportedProperty = properties.reported.serialNumber;
const family: number | null = properties.reported.family.number;
const state: "absent" | "single" | "repeated-identical" | "conflicting" =
  serial.state;
const card = createPhilipsCard(
  [
    { path: "PROP.TXT", size: bytes.length, open: () => ({ input: bytes }) },
    {
      path: "P0/00000010.001",
      size: bytes.length,
      open: () => ({ input: bytes }),
    },
  ],
  { source },
);
const handles = createHealthApi({
  identity: card.propertiesDevice("PROP.TXT"),
  chunk: card.device("P0/00000010.001", {
    expected: { fileVersion: 3, headerType: 1, family: 0 } as const,
  }),
  standaloneIdentity: philipsPropertiesDevice({
    source,
    open: () => ({ input: bytes }),
  }),
});
const identity = handles.device("identity");
await identity.start(undefined);
const p = await identity.getProfile();
if (p.status === "ok") {
  const profile: PhilipsProperties = p.data.profile;
  const raw: Uint8Array = p.raw.data.raw;
  const complete: boolean = p.raw.complete;
  const native: PhilipsProperties = identity.api.connection().metadata();
  // @ts-expect-error Reported serial is not an authenticated source or normalized measurement.
  const wrong: number = profile.reported.serialNumber.value;
  void [profile, raw, complete, native, wrong];
}
const chunkHandle = handles.device("chunk");
await chunkHandle.start(undefined);
const typed = await chunkHandle.getProfile();
if (typed.status === "ok" && typed.data.profile) {
  const version: 3 = typed.data.profile.header.fileVersion;
  const kind: "interval-v3" = typed.data.profile.header.layout;
  const family: 0 = typed.data.profile.header.family;
  const ext: number = typed.data.profile.header.extension;
  void [version, kind, family, ext];
}
// @ts-expect-error Identity has no invented physiological metrics.
identity.getSleep();
// @ts-expect-error One canonical native tools property.
identity.specific;
// @ts-expect-error Native family word may be absent/invalid/conflicting.
const guaranteedFamily: number = properties.reported.family.number;
void [serial, family, state, guaranteedFamily];
