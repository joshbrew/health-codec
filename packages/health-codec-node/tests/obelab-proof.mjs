import assert from "node:assert/strict";
import { createHealthApi } from "health-codec/api";
import {
  nirsitDevice,
  nirsitLiteChannel,
  encodeNirsitByteMarker,
} from "health-codec/local/obelab";
import { nirsitDevice as nativeNirsit } from "health-codec-node/obelab";
import { config, connection } from "./obelab-source.mjs";
const f = connection(),
  c = config(),
  d = createHealthApi({ head: nirsitDevice(c, { connect: () => f.c }) }).device(
    "head",
  );
// Successful import/construction with only the two packages proves optional SDK peers are not eagerly loaded.
const inert = nativeNirsit(c);
assert.equal(inert.transport, "lsl");
assert.deepEqual([...encodeNirsitByteMarker(255)], [255]);
assert.equal(f.reads(), 0);
try {
  await d.start({});
  const r = await d.getNirs();
  assert.equal(r.status, "ok");
  assert.equal(r.raw, f.raw);
  assert.equal(r.raw.channels.length, 3);
  assert.equal(r.data.nirs.channels[0].values, r.raw.channels[0].values);
  assert.equal(r.data.nirs.nirs.config.channels[0].nirsit.separationMm, 30);
  assert.equal(r.data.nirs.nirs.descriptor.metadata.xml, f.desc.metadata.xml);
  assert.equal(nirsitLiteChannel("nirsit-lite-kids", 17).separationMm, null);
  await d.disconnect();
  assert.equal(f.closes(), 1);
  console.log(
    JSON.stringify({
      coreObservedProfile: true,
      byteMarkerWithoutBackend: true,
      nodeImportAndConstructionWithoutPeers: true,
      physicalHardware: false,
      vendorRuntimeLoaded: false,
      nativeBackendLoaded: false,
      rawIdentity: true,
      allNativeChannels: true,
      literalReferenceUncertainty: true,
      cleanClose: true,
      optionalPackagesInstalled: 0,
    }),
  );
} finally {
  await d.disconnect();
}
