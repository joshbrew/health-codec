import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runBrowserMediaProof } from "./browser-media-proof.mjs";
await runBrowserMediaProof({
  title:
    "IntelliVue association and read-only commands in a browser module worker",
  resources: {
    "/fixtures/intellivue-control.mjs": fileURLToPath(
      new URL("../tests/fixtures/intellivue-control.mjs", import.meta.url),
    ),
    "/fixtures/intellivue.mjs": fileURLToPath(
      new URL("../tests/fixtures/intellivue.mjs", import.meta.url),
    ),
  },
  proof: async () => {
    const api = await import("/core/clinical/intellivue.js"),
      { offer, accepted, mdsPacket, attr, u16 } =
        await import("/fixtures/intellivue-control.mjs");
    const request = api.encodeIntellivueAssociationRequest(offer),
      options = { profile: offer.profile, contextId: 2 };
    const negotiated = api.negotiateIntellivueAssociation(
      offer,
      api.decodeIntellivueAssociation(accepted({ bits: 0x80000000 }), {
        profile: offer.profile,
      }),
    );
    const mds = api.decodeIntellivueMdsCreate(
      api.decodeIntellivueDataExport(
        mdsPacket([attr(0xabcd, u16(65535))]),
        options,
      ),
    );
    const ack = api.decodeIntellivueDataExport(
      api.encodeIntellivueMdsCreateResult(mds, 0xffffffff),
      options,
    );
    const poll = api.decodeIntellivueDataExport(
      api.encodeIntellivuePollRequest({
        profile: offer.profile,
        mds,
        invokeId: 123,
        pollNumber: 456,
        objectType: "numerics",
        attributeGroup: 0x0803,
        kind: "extended",
        negotiated,
        activePeriodTicks125us: 80000,
      }),
      options,
    );
    return {
      actualModuleWorker: true,
      associationBytes: request.length,
      acceptedCapabilities: negotiated.extension.waveforms === false,
      mdsNativeViews: mds.attributes[0].raw.buffer === mds.frame.raw.buffer,
      matchingAcknowledgment:
        ack.invokeId === mds.frame.invokeId &&
        ack.command.eventType === 3334 &&
        ack.command.relativeTicks125us === 0xffffffff,
      extendedPoll: poll.kind === "invoke" && poll.command.actionType === 61755,
      fixedShutdownBytes: [
        "release-request",
        "release-response",
        "abort",
      ].every(
        (kind) =>
          api.decodeIntellivueAssociation(
            api.encodeIntellivueAssociationControl(kind),
            { profile: offer.profile },
          ).kind === kind,
      ),
      liveSession: false,
      physicalHardware: false,
      optionalBackendsInstalled: 0,
    };
  },
  validate: (p) => {
    for (const key of [
      "actualModuleWorker",
      "acceptedCapabilities",
      "mdsNativeViews",
      "matchingAcknowledgment",
      "extendedPoll",
      "fixedShutdownBytes",
    ])
      assert.equal(p[key], true, key);
    assert.equal(p.liveSession, false);
    assert.equal(p.physicalHardware, false);
    assert.equal(p.optionalBackendsInstalled, 0);
  },
});
