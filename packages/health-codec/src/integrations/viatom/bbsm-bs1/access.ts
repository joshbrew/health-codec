/** Audited data-access scope, not physical/firmware acceptance. A caller must establish plaintext;
 * this profile never infers it from readable-looking data or reuses OxyII authentication.
 */
export const viatomBs1Access = Object.freeze({
  profile: "bbsm-bs1-sdk139-plaintext-readonly",
  payloadMode: "explicit-plaintext",
  plaintextAssurance: "caller-selected-not-cryptographically-verified",
  automaticEncryptionDetection: false,
  nativeHandshake: false,
  encryptedSession: Object.freeze({
    status: "requires-session-contract",
    implemented: false,
    reason: "missing-explicit-bootstrap-contract",
    requirements: Object.freeze([
      "exact-bs1-model-branch-and-firmware-contract",
      "caller-controlled-bootstrap-key-token-and-id-policy",
      "ff-package-type-decrypted-type-length-reserved-and-key-validation",
      "per-command-encrypted-error-empty-reply-policy",
      "bounded-provider-ownership-key-erasure-and-close",
      "independent-authorized-known-answer-vectors",
    ] as const),
  }),
  sourceIdentity: "host-selected-link-not-authenticated-device-or-patient",
  unknownConnectionOptions: "rejected-before-io",
  storedContent: "uninterpreted-public-sdk-filecontent",
} as const);

/** One canonical option set for native/common wrappers, including hidden/symbol keys. */
const connectionKeys = new Set<PropertyKey>([
  "profile",
  "source",
  "expectedDeviceId",
  "device",
  "openLink",
  "signal",
  "timeoutMs",
  "closeTimeoutMs",
  "maxPayloadBytes",
  "maxBufferedFrames",
  "maxBufferedBytes",
  "maxFiles",
]);
export const isBs1ConnectionKey = (key: PropertyKey): boolean =>
  connectionKeys.has(key);
