export const source = {
  targetUserId: "authorized-test-person",
  connectionId: "host-test",
  deviceId: "declared-device",
  transport: "file",
};
export const expected = {
  version: "Tekscan Pressure Measurement System synthetic",
  hardware: "synthetic-hardware",
  sensorType: "FSCAN",
};
export function movie({
  rows = 2,
  columns = 3,
  start = 1,
  end = 2,
  extra = [],
  frames,
} = {}) {
  return [
    "DATA_TYPE MOVIE",
    `VERSION ${expected.version}`,
    `HARDWARE ${expected.hardware}`,
    `SENSOR_TYPE ${expected.sensorType}`,
    `ROWS ${rows}`,
    `COLS ${columns}`,
    "ROW_SPACING 5.08 mm",
    "COL_SPACING 0.2 inches",
    "SECONDS_PER_FRAME 0.032",
    `START_FRAME ${start}`,
    `END_FRAME ${end}`,
    "UNITS PSI",
    "MIRROR_ROW 1",
    "MIRROR_COL 1",
    "COMMENTS:",
    "Original synthetic comment",
    ...extra,
    "ASCII_DATA @@",
    ...(frames ?? [
      "Frame 1, 0,, local clock text,,,Raw Sum=,,10",
      "B,0,-0",
      "1.25,NaN,Infinity",
      "",
      "Frame 2",
      "9007199254740993,-1.5e-2,",
      "B,0,-Infinity",
    ]),
    "@@",
    "",
  ].join("\r\n");
}
export const bytes = (s) => new TextEncoder().encode(s);
