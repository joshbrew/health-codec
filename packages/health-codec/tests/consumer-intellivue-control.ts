import {
  encodeIntellivueAssociationRequest,
  decodeIntellivueAssociation,
  negotiateIntellivueAssociation,
  decodeIntellivueMdsCreate,
  encodeIntellivueMdsCreateResult,
  encodeIntellivuePollRequest,
  type IntellivueDataExportFrame,
  type IntellivueAssociationRequestOptions,
} from "health-codec/clinical/intellivue";
const offer: IntellivueAssociationRequestOptions = {
  profile: "philips-data-export-2015-08",
  minPollPeriodTicks125us: 8000,
  receiveMtu: 1364,
  transmitMtu: 1364,
  extension: { numericPeriod: "realtime", waveforms: true },
};
const request: Uint8Array = encodeIntellivueAssociationRequest(offer);
declare const received: Uint8Array, frame: IntellivueDataExportFrame;
const response = decodeIntellivueAssociation(received, {
  profile: offer.profile,
});
if (response.kind === "accepted") {
  const revision: number = response.userInfo.protocolVersion;
  void revision;
  const a = response.userInfo.profiles[0];
  if (a.kind === "poll-profile") {
    const rate: number = a.minPollPeriodTicks125us;
    void rate;
  }
}
const negotiated = negotiateIntellivueAssociation(offer, response);
const create = decodeIntellivueMdsCreate(frame),
  ack: Uint8Array = encodeIntellivueMdsCreateResult(create, 0);
void encodeIntellivuePollRequest({
  profile: offer.profile,
  mds: create,
  kind: "extended",
  invokeId: 1,
  pollNumber: 1,
  objectType: "waves",
  attributeGroup: 0x0803,
  negotiated,
  activePeriodTicks125us: 80000,
});
void request;
void ack;
encodeIntellivueAssociationRequest({
  ...offer,
  // @ts-expect-error Numeric sources are explicit documented choices.
  extension: { numericPeriod: "automatic" },
});
encodeIntellivuePollRequest({
  profile: offer.profile,
  mds: create,
  // @ts-expect-error No Set/configuration commands are exposed by this encoder.
  kind: "set",
  invokeId: 1,
  pollNumber: 1,
  objectType: "waves",
  attributeGroup: 0,
});
// @ts-expect-error An acknowledgment needs an explicitly supplied native result clock.
encodeIntellivueMdsCreateResult(create);
// @ts-expect-error Association responses are discriminated native frames,not a boolean success.
negotiateIntellivueAssociation(offer, true);
const base = {
  profile: offer.profile,
  mds: create,
  invokeId: 1,
  pollNumber: 1,
  attributeGroup: 0x0803,
};
// @ts-expect-error Extended polling requires actual accepted negotiation.
encodeIntellivuePollRequest({
  ...base,
  kind: "extended",
  objectType: "numerics",
});
// @ts-expect-error Periodic options belong to extended requests.
encodeIntellivuePollRequest({
  ...base,
  kind: "single",
  objectType: "numerics",
  activePeriodTicks125us: 8000,
});
// @ts-expect-error Extended polls cannot target patient demographics.
encodeIntellivuePollRequest({
  ...base,
  kind: "extended",
  objectType: "patient-demographics",
  negotiated,
});
