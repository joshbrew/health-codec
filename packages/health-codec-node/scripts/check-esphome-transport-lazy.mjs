import { registerHooks } from "node:module";
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { startEsphomePeer } from "../tests/esphome-test-peer.mjs";
const seen = new Set(),
  hook = registerHooks({
    resolve(spec, context, next) {
      const r = next(spec, context);
      seen.add(r.url);
      return r;
    },
  }),
  loaded = (pattern) => [...seen].some((s) => pattern.test(s));
let c, p;
try {
  const { connectEsphomeNative } = await import("../src/esphome.mjs");
  assert.equal(loaded(/\/tcp-port\.mjs$|\/noise\.mjs$|^node:crypto$/), false);
  p = await startEsphomePeer({ mode: "plaintext" });
  c = await connectEsphomeNative(p.options);
  assert.equal(c.peer.authenticated, false);
  assert.equal(loaded(/\/tcp-port\.mjs$/), true);
  assert.equal(loaded(/\/noise\.mjs$|^node:crypto$/), false);
  await c.close();
  c = undefined;
  await p.close();
  p = await startEsphomePeer();
  c = await connectEsphomeNative(p.options);
  assert.equal(c.peer.authenticated, true);
  assert.equal(loaded(/\/noise\.mjs$/), true);
  assert.equal(loaded(/^node:crypto$/), true);
  const allowed = [
    '/health-codec-node/src/esphome.mjs',
    '/health-codec-node/src/integrations/esphome/client.mjs',
    '/health-codec-node/src/integrations/esphome/noise.mjs',
    '/health-codec-node/src/transports/network/tcp-port.mjs',
    '/health-codec/dist/core/index.js',
    '/health-codec/dist/local/esphome/native.js',
    '/health-codec/dist/local/ports.js',
  ];
  const modules=[...seen].filter(s=>s.startsWith('file:'));
  for(const url of modules)assert.ok(allowed.some(p=>url.replaceAll('\\','/').endsWith(p)),url);
  await c.close();
  c = undefined;
  const proof = {
    inertImportNoTcpOrCrypto: true,
    plaintextLoadsNoNoiseCrypto: true,
    noiseLoadsOnlyOnSelectedConnection: true,
    externalRuntimeDependencies: 0,
    otherBackendLoaded: false,
    selectedModules:modules.map(s=>allowed.find(p=>s.endsWith(p))).sort(),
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
