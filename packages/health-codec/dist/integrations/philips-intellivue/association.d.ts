import type { IntellivueAssociationRequestOptions, IntellivueAssociationDecodeOptions, IntellivueAssociationFrame, IntellivueNegotiatedAssociation } from "./association-types.js";
/** Prepare the documented read-only polling profile;no numeric priority-list grant or Set command is requested. Context2 is fixed by these building blocks. */
export declare function encodeIntellivueAssociationRequest(input: IntellivueAssociationRequestOptions): Uint8Array;
/** One session-control datagram. The accepted-response user-data markers follow guide73;other presentation bytes remain native raw data,not a general ACSE decoder. */
export declare function decodeIntellivueAssociation(input: Uint8Array, options: IntellivueAssociationDecodeOptions): IntellivueAssociationFrame;
/** Validate the actual accepted offer. Missing extensions are reported as null,never treated as requested/granted features. Does not establish an association or authenticate the sender. */
export declare function negotiateIntellivueAssociation(request: IntellivueAssociationRequestOptions, response: IntellivueAssociationFrame): Readonly<IntellivueNegotiatedAssociation>;
/** Prepare a fixed session-control message;no I/O,implicit retries or monitor settings changes. */
export declare function encodeIntellivueAssociationControl(kind: "release-request" | "release-response" | "abort"): Uint8Array;
