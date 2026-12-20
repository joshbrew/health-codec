import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title: "IntelliVue passive data export in a browser module worker",
  resources: {
    "/fixtures/intellivue.mjs": fileURLToPath(
      new URL("../tests/fixtures/intellivue.mjs", import.meta.url),
    ),
    "/fixtures/intellivue-metadata.mjs": fileURLToPath(
      new URL("../tests/fixtures/intellivue-metadata.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const {
        decodeIntellivueDataExport,
        decodeIntellivueFloat,
        intellivueMetadataDefinitions,
        createIntellivueTransactionTracker,
      } = await import("/core/clinical/intellivue.js"),
      { packet, options } = await import("/fixtures/intellivue.mjs");
    const { attributePacket, attr, metadataWire } =
      await import("/fixtures/intellivue-metadata.mjs");
    const metadata = decodeIntellivueDataExport(
      attributePacket(
        attr(0x0902, metadataWire("alarms")),
        attr(0x095c, metadataWire("text")),
      ),
      options,
    ).command.attributes;
    const tracker = createIntellivueTransactionTracker();
    tracker.push(decodeIntellivueDataExport(packet({ ro: 5 }), options), 0);
    const linked = tracker.push(
      decodeIntellivueDataExport(packet(), options),
      1,
    );
    tracker.finish();
    const bytes = packet(),
      r = decodeIntellivueDataExport(bytes, options),
      a = r.command.poll.contexts[0].observations[0].attributes[0];
    bytes.fill(0);
    return {
      actualModuleWorker: true,
      metadataDefinitions:
        Object.keys(intellivueMetadataDefinitions).length === 53,
      alarmFields:
        metadata[0].alarms[0].alertType === 0x0401 &&
        metadata[0].alarms[0].info.decoded.flags === 0x7e00,
      exactUtf16: metadata[1].value.text === "A\ue40d\ud800\0",
      linkedPackets:
        linked.kind === "complete" && linked.transaction.frames.length === 2,
      trackerFreed:
        tracker.stats().bufferedBytes === 0 && tracker.stats().closed,
      exactOwnedBytes: r.raw[0] === 225,
      sharedChildViews:
        a.value.raw.buffer === r.raw.buffer &&
        a.valueBytes.buffer === r.raw.buffer,
      nativeQuality: a.value.state.raw === 0,
      nativeUnit: a.value.unitCode === 2720,
      nativeRelativeClock: r.command.poll.relativeTicks125us === 4294967294,
      invalidAbsoluteClock: r.command.poll.absoluteTime.invalid,
      decimalValue: a.value.value.value === 32,
      nresPreserved:
        decodeIntellivueFloat(0x00800000).kind === "nres" &&
        decodeIntellivueFloat(0x00800000).value === null,
      minExponent: decodeIntellivueFloat(0x80000001).exponent === -128,
      contextHandle:
        r.command.poll.contexts[0].contextId === 7 &&
        r.command.poll.contexts[0].observations[0].handle === 11,
      synthetic: true,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
    };
  },
  validate: (p) => {
    for (const k of [
      "actualModuleWorker",
      "metadataDefinitions",
      "alarmFields",
      "exactUtf16",
      "linkedPackets",
      "trackerFreed",
      "exactOwnedBytes",
      "sharedChildViews",
      "nativeQuality",
      "nativeUnit",
      "nativeRelativeClock",
      "invalidAbsoluteClock",
      "decimalValue",
      "nresPreserved",
      "minExponent",
      "contextHandle",
      "synthetic",
    ])
      assert.equal(p[k], true, k);
    assert.equal(p.physicalHardware, false);
    assert.equal(p.optionalBackendsInstalled, 0);
  },
});
