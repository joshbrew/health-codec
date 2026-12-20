/** Audited data-access scope, not physical/firmware acceptance. A caller must establish plaintext;
 * this profile never infers it from readable-looking data or reuses OxyII authentication.
 */
export declare const viatomBs1Access: Readonly<{
    readonly profile: "bbsm-bs1-sdk139-plaintext-readonly";
    readonly payloadMode: "explicit-plaintext";
    readonly plaintextAssurance: "caller-selected-not-cryptographically-verified";
    readonly automaticEncryptionDetection: false;
    readonly nativeHandshake: false;
    readonly encryptedSession: Readonly<{
        status: "requires-session-contract";
        implemented: false;
        reason: "missing-explicit-bootstrap-contract";
        requirements: readonly ["exact-bs1-model-branch-and-firmware-contract", "caller-controlled-bootstrap-key-token-and-id-policy", "ff-package-type-decrypted-type-length-reserved-and-key-validation", "per-command-encrypted-error-empty-reply-policy", "bounded-provider-ownership-key-erasure-and-close", "independent-authorized-known-answer-vectors"];
    }>;
    readonly sourceIdentity: "host-selected-link-not-authenticated-device-or-patient";
    readonly unknownConnectionOptions: "rejected-before-io";
    readonly storedContent: "uninterpreted-public-sdk-filecontent";
}>;
export declare const isBs1ConnectionKey: (key: PropertyKey) => boolean;
