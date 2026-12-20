import { registerHooks } from "node:module";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { startEsphomePeer } from "../tests/esphome-test-peer.mjs";
// Inert checks run before loading fixture factories or creating a connection.
const seen = new Set(),
  hook = registerHooks({
    resolve(spec, context, next) {
      const r = next(spec, context);
      seen.add(r.url);
      return r;
    },
  });
let p, c;
try {
  const { connectEsphomeDevice } = await import("../src/esphome-session.mjs");
  assert.equal(
    [...seen].some((s) => /\/dist\/api\/(?:local|index)\.js$/.test(s)),
    false,
  );
  assert.equal(
    [...seen].some((s) => /\/ports\.mjs$|\/noise\.mjs$|^node:crypto$/.test(s)),
    false,
  );
  const { selectedFixture } =
    await import("../tests/esphome-selected-fixture.mjs");
  p = await startEsphomePeer(selectedFixture());
  c = await connectEsphomeDevice(
    { pulse: { domain: "sensor", objectId: "pulse" } },
    p.options,
  );
  await c.current("pulse");
  assert.equal(
    [...seen].some((s) => /\/dist\/api\/(?:local|index)\.js$/.test(s)),
    false,
  );
  await c.close();
  c = undefined;
  const { esphomeNativeDevice } = await import("../src/esphome-device.mjs");
  const definition = esphomeNativeDevice(
    { heartRate: { domain: "sensor", objectId: "pulse" } },
    p.options,
  );
  assert.equal(typeof definition.getHeartRate, "function");
  assert.equal(
    [...seen].some((s) => /\/dist\/api\/local\.js$/.test(s)),
    true,
  );
  const proof = {
    ownerImportInert: true,
    ownerExcludesCommonRuntime: true,
    commonBridgeOnlyWhenSelected: true,
    externalBackendsInstalled: false,
    physicalEsphome: false,
  };
  if (process.argv[2])
    await writeFile(process.argv[2], JSON.stringify(proof, null, 2) + "\n");
  console.log(JSON.stringify(proof));
} finally {
  hook.deregister();
  await c?.close();
  await p?.close();
}
