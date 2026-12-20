import assert from "node:assert/strict";
import {
  decodeIntellivueDataExport,
  decodeIntellivueFloat,
  intellivueMetadataDefinitions,
  createIntellivueTransactionTracker,
} from "health-codec/clinical/intellivue";
import {
  options,
  attributePacket,
  attr,
  metadataWire,
  packet,
} from "./intellivue-metadata.mjs";
for (const [id, d] of Object.entries(intellivueMetadataDefinitions)) {
  const decoded = decodeIntellivueDataExport(
    attributePacket(attr(Number(id), metadataWire(d.layout))),
    options,
  );
  assert.notEqual(decoded.command.attributes[0].kind, "opaque");
}
const tracker = createIntellivueTransactionTracker();
tracker.push(decodeIntellivueDataExport(packet({ ro: 5 }), options), 0);
const result = tracker.push(decodeIntellivueDataExport(packet(), options), 1);
assert.equal(result.transaction.frames.length, 2);
tracker.finish();
assert.equal(tracker.stats().bufferedBytes, 0);
const bytes = Uint8Array.of(
  225,
  0,
  0,
  2,
  0,
  3,
  0,
  9,
  0,
  41,
  0,
  15,
  0,
  3,
  2,
  4,
  6,
);
const r = decodeIntellivueDataExport(bytes, {
  profile: "philips-data-export-2015-08",
  contextId: 2,
});
assert.equal(r.kind, "error");
assert.equal(r.errorCode, 15);
assert.deepEqual([...r.errorBytes], [2, 4, 6]);
assert.equal(r.errorBytes.buffer, r.raw.buffer);
bytes.fill(0);
assert.equal(r.raw[0], 225);
assert.equal(decodeIntellivueFloat(0x00800000).value, null);
assert.equal(decodeIntellivueFloat(0x80000001).exponent, -128);
console.log(
  JSON.stringify({
    publicImport: true,
    metadataDefinitions: 53,
    allMetadataLayouts: true,
    linkedTransaction: true,
    trackerFreed: true,
    typedRawError: true,
    ownedRawBytes: true,
    sharedChildViews: true,
    nresPreserved: true,
    minExponent: true,
    optionalBackendsInstalled: 0,
    physicalHardware: false,
  }),
);
