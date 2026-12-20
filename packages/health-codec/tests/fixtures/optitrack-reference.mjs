import { readFile } from "node:fs/promises";
export const reference = JSON.parse(
  await readFile(
    new URL("./optitrack-reference.json", import.meta.url),
    "utf8",
  ),
);
