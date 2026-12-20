import { readFileSync } from "node:fs";
export const ventilatorReportVectors = JSON.parse(
  readFileSync(
    new URL("./philips-ventilator-reports-reference.json", import.meta.url),
    "utf8",
  ),
).vectors;
export const ventilatorReportBytes = (name) =>
  Uint8Array.from(Buffer.from(ventilatorReportVectors[name].hex, "hex"));
const load = (name) =>
  new Uint8Array(readFileSync(new URL(name, import.meta.url)));
export const ventilatorHumidity = () =>
  load("./philips-ventilator-humidity.bin");
export const ventilatorHumidityTruth = () =>
  load("./philips-ventilator-humidity-reference.bin");
export const ventilatorScalars = () => load("./philips-ventilator-scalars.bin");
