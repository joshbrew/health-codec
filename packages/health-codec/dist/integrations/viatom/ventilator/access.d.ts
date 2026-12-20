/** Audited implementation boundary, not firmware compatibility or device acceptance.
 * Native encrypted bootstrap must have an explicit caller-controlled contract;
 * the OxyII handshake/provider cannot be selected by this plaintext profile.
 */
export declare const viatomVentilatorAccess: Readonly<{
    readonly profile: "ventilator-sdk139-plaintext-readonly";
    readonly payloadMode: "explicit-plaintext";
    readonly automaticEncryptionDetection: false;
    readonly nativeHandshake: false;
    readonly encryptedSession: Readonly<{
        status: "requires-session-contract";
        implemented: false;
        reason: "missing-explicit-bootstrap-contract";
        requirements: readonly ["exact-model-branch-and-firmware-contract", "caller-controlled-bootstrap-key-token-and-id-policy", "bootstrap-request-and-returned-key-validation", "per-command-encrypted-error-empty-reply-policy", "bounded-provider-ownership-key-erasure-and-close", "independent-authorized-known-answer-vectors"];
    }>;
    readonly unknownConnectionOptions: "rejected-before-io";
}>;
export declare const isVentilatorConnectionKey: (key: PropertyKey) => boolean;
