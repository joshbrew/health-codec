import type { IntellivueDecodeOptions } from "./types.js";
export type IntellivueNumericPeriod = "realtime" | "12s" | "60s" | "300s";
/** Explicit client offer for the documented context2 building blocks. This only prepares bytes; it never opens or sends to a monitor. */
export interface IntellivueAssociationRequestOptions {
    readonly profile: IntellivueDecodeOptions["profile"];
    /** Native125us ticks;no automatic scheduler. Range1..u32. */
    readonly minPollPeriodTicks125us: number;
    /** Maximum protocol command bytes,excluding SP/RO headers;LAN range300..1364. */
    readonly receiveMtu: number;
    readonly transmitMtu: number;
    /** One explicit numeric source is required for an extension offer. */
    readonly extension?: {
        readonly numericPeriod: IntellivueNumericPeriod;
        readonly waveforms?: boolean;
        readonly enumerations?: boolean;
        readonly dynamicModalities?: boolean;
    };
}
export type IntellivueAssociationAttribute = ({
    readonly kind: "opaque";
} | {
    readonly kind: "poll-profile";
    readonly revision: number;
    readonly minPollPeriodTicks125us: number;
    readonly receiveMtu: number;
    readonly transmitMtu: number;
    readonly maximumTransmitBandwidth: number;
    readonly options: number;
    readonly packages: readonly IntellivueAssociationAttribute[];
} | {
    readonly kind: "poll-extension";
    readonly options: number;
    readonly attributes: readonly IntellivueAssociationAttribute[];
}) & {
    readonly id: number;
    readonly raw: Uint8Array;
    readonly valueBytes: Uint8Array;
};
export interface IntellivueAssociationUserInfo {
    readonly protocolVersion: number;
    readonly nomenclatureVersion: number;
    readonly functionalUnits: number;
    readonly systemType: number;
    readonly startupMode: number;
    readonly options: readonly IntellivueAssociationAttribute[];
    readonly profiles: readonly IntellivueAssociationAttribute[];
    readonly raw: Uint8Array;
}
type AssociationBase = {
    readonly profile: IntellivueDecodeOptions["profile"];
    readonly spduType: number;
    readonly raw: Uint8Array;
    readonly body: Uint8Array;
};
/** Native session control;16zero trailer and exact user-data lengths are checked for accepted association responses. Unknown presentation bytes stay raw. */
export type IntellivueAssociationFrame = AssociationBase & ({
    readonly kind: "accepted";
    readonly userInfo: IntellivueAssociationUserInfo;
} | {
    readonly kind: "refused" | "release-request" | "release-response" | "abort" | "unknown";
});
export interface IntellivueAssociationDecodeOptions {
    readonly profile: IntellivueDecodeOptions["profile"];
    readonly maxPacketBytes?: number;
    /** All nested AVAs share this budget;default1024,max16384. */
    readonly maxItems?: number;
}
/** Checked negotiated values,not authenticated peer identity or proof of MDS readiness. */
export interface IntellivueNegotiatedAssociation {
    readonly contextId: 2;
    readonly minPollPeriodTicks125us: number;
    readonly receiveMtu: number;
    readonly transmitMtu: number;
    readonly associationTimeoutMs: number;
    readonly extension: null | Readonly<{
        numericPeriod: IntellivueNumericPeriod;
        waveforms: boolean;
        enumerations: boolean;
        dynamicModalities: boolean;
    }>;
    readonly response: Extract<IntellivueAssociationFrame, {
        kind: "accepted";
    }>;
}
export {};
