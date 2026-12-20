import * as api from "health-codec/clinical/intellivue";
import {
  offer,
  accepted,
  mdsPacket,
  attr,
  u16,
} from "./intellivue-control.mjs";
const check = (v) => {
  if (!v) throw Error("IntelliVue control proof failed");
};
const request = api.encodeIntellivueAssociationRequest(offer);
const response = api.decodeIntellivueAssociation(
  accepted({ bits: 0x80000000 }),
  { profile: offer.profile },
);
const negotiated = api.negotiateIntellivueAssociation(offer, response);
check(!negotiated.extension.waveforms);
const mds = api.decodeIntellivueMdsCreate(
  api.decodeIntellivueDataExport(mdsPacket([attr(0xabcd, u16(65535))]), {
    profile: offer.profile,
    contextId: 2,
  }),
);
const ack = api.decodeIntellivueDataExport(
  api.encodeIntellivueMdsCreateResult(mds, 0xffffffff),
  { profile: offer.profile, contextId: 2 },
);
check(
  ack.invokeId === mds.frame.invokeId &&
    ack.command.eventType === 3334 &&
    ack.command.relativeTicks125us === 0xffffffff,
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
  { profile: offer.profile, contextId: 2 },
);
check(poll.kind === "invoke" && poll.command.actionType === 61755);
check(mds.attributes[0].raw.buffer === mds.frame.raw.buffer);
for (const kind of ["release-request", "release-response", "abort"])
  check(
    api.decodeIntellivueAssociation(
      api.encodeIntellivueAssociationControl(kind),
      { profile: offer.profile },
    ).kind === kind,
  );
console.log(
  JSON.stringify({
    associationBytes: request.length,
    acceptedCapabilities: true,
    mdsNativeViews: true,
    matchingAcknowledgment: true,
    extendedPoll: true,
    fixedShutdownBytes: true,
    physicalHardware: false,
    liveSession: false,
    optionalBackendsInstalled: 0,
  }),
);
