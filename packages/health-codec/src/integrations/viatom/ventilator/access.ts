/** Audited implementation boundary, not firmware compatibility or device acceptance.
 * Native encrypted bootstrap must have an explicit caller-controlled contract;
 * the OxyII handshake/provider cannot be selected by this plaintext profile.
 */
export const viatomVentilatorAccess = Object.freeze({
  profile: "ventilator-sdk139-plaintext-readonly",
  payloadMode: "explicit-plaintext",
  automaticEncryptionDetection: false,
  nativeHandshake: false,
  encryptedSession: Object.freeze({
    status: "requires-session-contract",
    implemented: false,
    reason: "missing-explicit-bootstrap-contract",
    requirements: Object.freeze([
      "exact-model-branch-and-firmware-contract",
      "caller-controlled-bootstrap-key-token-and-id-policy",
      "bootstrap-request-and-returned-key-validation",
      "per-command-encrypted-error-empty-reply-policy",
      "bounded-provider-ownership-key-erasure-and-close",
      "independent-authorized-known-answer-vectors",
    ] as const),
  }),
  unknownConnectionOptions: "rejected-before-io",
} as const);

/** One canonical set of accepted connection options. Wrappers must consume their
 * own fields before delegating; unknown security options must never be ignored.
 */
const ventilatorConnectionKeys = new Set([
  "profile",
  "model",
  "source",
  "expectedDeviceId",
  "device",
  "openLink",
  "signal",
  "timeoutMs",
  "closeTimeoutMs",
  "maxPayloadBytes",
  "maxSamples",
  "maxBufferedFrames",
  "maxBufferedBytes",
  "maxRecords",
]);
export const isVentilatorConnectionKey = (key: PropertyKey): boolean =>
  typeof key === "string" && ventilatorConnectionKeys.has(key);
