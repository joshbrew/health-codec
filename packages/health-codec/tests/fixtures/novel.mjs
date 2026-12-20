export const source = {
  targetUserId: "fixture-owner",
  connectionId: "novel-recording",
  deviceId: "selected-export",
  transport: "novel-file",
};
const ids = Array.from({ length: 99 }, (_, i) => i + 1);
export const pedarHeader = [
  "file name:  SYNTHETIC.sol\tdate/time  01.01.24 12.00",
  "sensor type:  synthetic-only",
  "total time [secs]:  0.030\ttime per frame [secs]:  0.01000\tscanning rate [Hz]:   100",
  "pressure values in  kPa",
  "",
  "mask definition: ",
  "left insole: " + ids.join(",") + ",",
  "right insole: " + ids.join(",") + ",",
  "",
  "time[secs]\t" + [...ids, ...ids].join("\t") + "\t",
];
export const pedarRows = [
  [
    "0.01",
    ...Array.from({ length: 198 }, (_, i) =>
      i === 1 ? "-0" : i === 2 ? "NaN" : i === 100 ? "inf" : String(i + 0.25),
    ),
  ].join("\t") + "\t",
  ["0.03", ...Array.from({ length: 198 }, (_, i) => String(-i))].join("\t") +
    "\t",
];
export const pedarText = () =>
  pedarHeader.join("\n") + "\n" + pedarRows.join("\n") + "\n";
export const pedarBytes = () => new TextEncoder().encode(pedarText());
export const loadsolColumns = [
  { label: "left time", kind: "time", unit: "s" },
  {
    label: "left forefoot",
    kind: "force",
    unit: "N",
    clockColumn: 0,
    side: "left",
  },
  {
    label: "left heel",
    kind: "force",
    unit: "N",
    clockColumn: 0,
    side: "left",
  },
  {
    label: "left total",
    kind: "force",
    unit: "N",
    clockColumn: 0,
    side: "left",
  },
  { label: "right time", kind: "time", unit: "s" },
  {
    label: "right heel",
    kind: "force",
    unit: "N",
    clockColumn: 4,
    side: "right",
  },
  {
    label: "right forefoot",
    kind: "force",
    unit: "N",
    clockColumn: 4,
    side: "right",
  },
  {
    label: "right total",
    kind: "force",
    unit: "N",
    clockColumn: 4,
    side: "right",
  },
  { label: "phone time", kind: "time", unit: "s" },
  {
    label: "phone x",
    kind: "accelerometer",
    unit: "native-unspecified",
    clockColumn: 8,
    axis: "x",
  },
  {
    label: "phone y",
    kind: "accelerometer",
    unit: "native-unspecified",
    clockColumn: 8,
    axis: "y",
  },
  {
    label: "phone z",
    kind: "accelerometer",
    unit: "native-unspecified",
    clockColumn: 8,
    axis: "z",
  },
];
export const loadsolHeader = [
  "File:  loadsol SYNTHETIC",
  "Comment: synthetic only",
  "SYNTH-L forefoot heel total   SYNTH-R heel forefoot total   phone",
  "Time [secs] Force [N] Force [N] Force [N] Time [secs] Force [N] Force [N] Force [N] Time [secs] xAcc yAcc zAcc",
];
export const loadsolRows = [
  "0 1,000.25 20 1,020.25 0.005 40 50 90 0.006 -0 -0.9 0.1",
  "0.01 75 150 225 0.025 0 95 95 0.027 0.34 NaN inf",
];
export const loadsolText = () =>
  loadsolHeader.join("\n") + "\n" + loadsolRows.join("\n");
export const loadsolBytes = () => new TextEncoder().encode(loadsolText());
