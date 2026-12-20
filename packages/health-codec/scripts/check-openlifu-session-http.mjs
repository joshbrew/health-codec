import { proveOpenLifuHttp } from "../../health-codec-node/tests/openlifu-http-proof.mjs";
import { writeFile } from "node:fs/promises";
const result = await proveOpenLifuHttp();
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
