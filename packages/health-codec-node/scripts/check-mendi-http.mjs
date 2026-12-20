import { copyFile, writeFile } from "node:fs/promises";
import { proveMendiHttp } from "../tests/mendi-http-proof.mjs";
// Original synthetic peer only;the worker owns its own selected structural GATT instance.
await copyFile(
  new URL("../../health-codec/tests/fixtures/mendi-gatt.mjs", import.meta.url),
  new URL("../tests/mendi-gatt.mjs", import.meta.url),
);
const result = await proveMendiHttp();
if (process.argv[2])
  await writeFile(
    process.argv[2],
    JSON.stringify(result, null, 2) + "\n",
    "utf8",
  );
console.log(JSON.stringify(result));
