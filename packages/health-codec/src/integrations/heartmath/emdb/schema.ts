/** Exact selected historical PrimaryData schema;SQLite container parsing remains host-owned. */
export const emWaveMetadataKinds = Object.freeze({
  TestRecID: "integer",
  ClientRecID: "integer",
  DateCreated: "integer",
  LastModified: "integer",
  Title: "text",
  Comment: "text",
  CoreModuleVersion: "text",
  SensorVersion: "text",
  ChallengeLevel: "integer",
  PulseStartTime: "integer",
  PulseEndTime: "integer",
  IBIStartTime: "integer",
  IBIEndTime: "integer",
  ZoneEPStartTime: "integer",
  ZoneEPEndTime: "integer",
  PulseIntervalTime: "real",
  IBIIntervalTime: "real",
  EntrainmentIntervalTime: "real",
  PctMedium: "real",
  PctHigh: "real",
  Endian: "integer",
  e2Starttime: "integer",
  e2DevID: "text",
  e2FWVer: "text",
} as const);
export const emWaveInt32Fields = Object.freeze([
  "LiveIBI",
  "SampledIBI",
  "ArtifactFlag",
  "AccumZoneScore",
  "ZoneScore",
  "EntrainmentParameter",
] as const);
export const emWaveOpaqueFields = Object.freeze([
  "Free2",
  "Free3",
  "Tags",
  "PowerSpectrum",
] as const);
export const emWaveBlobFields = Object.freeze([
  "Pulse",
  ...emWaveInt32Fields,
  ...emWaveOpaqueFields,
] as const);
export const emWavePrimaryColumns = Object.freeze([
  ...Object.keys(emWaveMetadataKinds),
  ...emWaveBlobFields,
]);
