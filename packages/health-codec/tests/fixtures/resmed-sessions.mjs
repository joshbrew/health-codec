import { createResmedCard } from "../../dist/files/resmed.js";
import { strFixture, strSource as source } from "./resmed-str.mjs";
export { source };
export const sessionOptions = {
  strPath: "STR.edf",
  strStartDate: "2026-10-01",
  clock: "shared-device-local-civil",
};
export const brp = "DATALOG/20261001/20261001_130000_BRP.edf",
  pld = "DATALOG/20261001/20261001_151000_PLD.edf",
  eve = "DATALOG/20261001/20261001_120000_EVE.edf";
// Independent fixed-width patching of synthetic EDF fixtures;no source cards,model claims or production session arithmetic.
export function patch(bytes, at, width, value) {
  const b = bytes.slice(),
    e = new TextEncoder().encode(value);
  if (e.length > width) throw Error("Fixture overflow");
  b.fill(32, at, at + width);
  b.set(e, at);
  return b;
}
export function sessionStr({
  on = [
    [60, 180],
    [60, 180],
  ],
  off = [
    [120, 240],
    [120, 240],
  ],
  date = "01.10.26",
  time = "12.00.00",
  serial = "SRN=00001234 native",
  duration = 86400,
  annotationRecords,
} = {}) {
  const signals = [
    { label: "Mask On", records: on, unit: "min" },
    { label: "Mask Off", records: off, unit: "min" },
    { label: "Mask Events", records: on.map(() => [4]) },
    { label: "Mode", records: on.map(() => [11]) },
    { label: "Unknown", records: on.map(() => [-7]) },
  ];
  if (annotationRecords)
    signals.push({
      label: "EDF Annotations",
      records: annotationWords(annotationRecords),
    });
  let b = strFixture(signals, { startDate: date, duration });
  if (annotationRecords) b = patch(b, 192, 44, "EDF+C");
  return patch(patch(b, 176, 8, time), 88, 80, serial);
}
export function numericDetail({
  date = "01.10.26",
  time = "13.00.00",
  serial = "SRN=00001234 native",
  duration = 600,
  records = 2,
} = {}) {
  return patch(
    patch(
      strFixture(
        [
          {
            label: "Flow",
            records: Array.from({ length: records }, (_, i) => [i]),
            unit: "L/s",
          },
        ],
        { startDate: date, duration },
      ),
      176,
      8,
      time,
    ),
    88,
    80,
    serial,
  );
}
function annotationWords(annotationRecords) {
  return annotationRecords.map((text) => {
    const bytes = new Uint8Array(128);
    bytes.set(new TextEncoder().encode(text));
    return Array.from({ length: 64 }, (_, i) =>
      new DataView(bytes.buffer).getInt16(i * 2, true),
    );
  });
}
export function eventDetail({
  serial = "SRN=00001234 native",
  reserved = "EDF+C",
  annotationRecords = [
    "+0\x14\x14\0+3600\x151.5\x14native event A\x14\0+10800\x14native event B\x14\0",
  ],
} = {}) {
  const words = annotationWords(annotationRecords);
  return patch(
    patch(
      patch(
        strFixture([{ label: "EDF Annotations", records: words }], {
          duration: 86400,
        }),
        176,
        8,
        "12.00.00",
      ),
      88,
      80,
      serial,
    ),
    192,
    44,
    reserved,
  );
}
export function identification(serial = "00001234") {
  return new TextEncoder().encode(
    JSON.stringify({
      FlowGenerator: {
        IdentificationProfiles: {
          Product: {
            SerialNumber: serial,
            ProductName: "synthetic;not firmware",
          },
        },
      },
    }),
  );
}
export function selectedCard(
  entries = [
    ["STR.edf", sessionStr()],
    ["Identification.json", identification()],
    [brp, numericDetail()],
    [pld, numericDetail({ time: "15.10.00", duration: 120 })],
    [eve, eventDetail()],
  ],
  { openHook, closeHook, readHook } = {},
) {
  const opens = [],
    closes = [],
    reads = [];
  const files = entries.map(([path, input]) => ({
    path,
    size: input.length,
    open: async (signal) => {
      opens.push(path);
      await openHook?.(path, signal);
      return {
        input: {
          size: input.length,
          read: async (at, n, s) => {
            reads.push([path, at, n]);
            await readHook?.(path, at, n, s);
            return input.slice(at, at + n);
          },
        },
        close: async () => {
          closes.push(path);
          return closeHook?.(path);
        },
      };
    },
  }));
  return { card: createResmedCard(files, { source }), opens, closes, reads };
}
