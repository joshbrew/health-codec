import { type SourceIdentity } from "../../core/index.js";
import { type DatagramPort, type DatagramCloseReport } from "../../local/datagrams.js";
import { type IntellivueDataExportFrame, type IntellivueDecodeOptions } from "./types.js";
export interface IntellivueFeedOptions extends IntellivueDecodeOptions {
    /** Explicitly authorized/already-associated data-export packets. This does not request an association or send commands. */
    readonly mode: "passive-authorized-packets";
    readonly source: SourceIdentity;
    readonly openDatagrams: (signal: AbortSignal) => DatagramPort | Promise<DatagramPort>;
    readonly signal?: AbortSignal;
    /** Setup/per-read bound,default15s,max300s. */ readonly timeoutMs?: number;
    /** Default2s,max30s acknowledgment wait;forced cleanup is reported. */ readonly closeTimeoutMs?: number;
}
export type IntellivueSessionMetadata = Required<IntellivueDecodeOptions> & ({
    readonly mode: "passive-authorized-packets";
} | {
    readonly mode: "active-read-only";
    readonly initialDatagramIndex: number;
});
export interface IntellivueReading {
    readonly source: Readonly<SourceIdentity>;
    readonly frame: IntellivueDataExportFrame;
    /** Host receipt supplied by the authorized source;not monitor/acquisition time. */ readonly receivedTimeMs: number;
    /** Local datagram order only;not a device counter or loss estimate. */ readonly receivedDatagramIndex: number;
    readonly peer?: Readonly<{
        address: string;
        port: number;
    }>;
}
export interface IntellivueSession {
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    metadata(): Readonly<IntellivueSessionMetadata>;
    /** One complete Data Export APDU per read. Linked replies remain individual packets;use the explicit tracker when complete groups are needed. */
    read(): Promise<IntellivueReading>;
    stats(): Readonly<{
        datagrams: number;
        packets: number;
    }>;
    close(): Promise<DatagramCloseReport>;
}
export declare function snapshotIntellivueSource(input: unknown): Readonly<SourceIdentity>;
export declare function snapshotIntellivueMetadata(input: unknown): Readonly<IntellivueSessionMetadata>;
/** Owns a single granted packet port through the canonical cross-integration owner.
 * Pure demand reads:no association,polling,acknowledgment,prefetch,linked retention or socket discovery. */
export declare function openIntellivueFeed(input: IntellivueFeedOptions): Promise<IntellivueSession>;
