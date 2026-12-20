import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
import { proveEsphomeNative } from "../tests/esphome-native-proof.mjs";
const reference = JSON.parse(
    await readFile(
      new URL("../tests/esphome-native-oracle.json", import.meta.url),
      "utf8",
    ),
  ),
  node = await proveEsphomeNative(
    () => import("../dist/local/esphome/native.js"),
    () => import("../tests/esphome-native-fixture.mjs"),
    reference,
  );
let browser;
await runBrowserMediaProof({
  title: "ESPHome native wire codec in an actual browser worker",
  resources: Object.fromEntries(
    [
      "esphome-native-proof.mjs",
      "esphome-native-fixture.mjs",
      "esphome-native-oracle.json",
    ].map((p) => [
      "/" + p,
      fileURLToPath(new URL("../tests/" + p, import.meta.url)),
    ]),
  ),
  proof: async () => {
    const { proveEsphomeNative } = await import("/esphome-native-proof.mjs"),
      reference = await (await fetch("/esphome-native-oracle.json")).json();
    return {
      ...(await proveEsphomeNative(
        () => import("/core/local/esphome/native.js"),
        () => import("/esphome-native-fixture.mjs"),
        reference,
      )),
      actualModuleWorker: true,
    };
  },
  validate: (r) => {
    assert.equal(r.messages, 184);
    assert.equal(r.framed, 160);
    assert.equal(r.actualModuleWorker, true);
    browser = r;
  },
});
const result = { node, browser, protocolCodecOnly: true, networkDevice: false };
if (process.argv[2])
  await writeFile(process.argv[2], JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result));
