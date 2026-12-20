import { readFile } from "node:fs/promises";
export const reference = JSON.parse(
  await readFile(new URL("./xsens-reference.json", import.meta.url), "utf8"),
);
