import { type BinaryFileSource } from './binary.js';
import { type XmlAttribute, type XmlReadOptions, type XmlRecord, type XmlRecordOptions } from './xml.js';
export type HealthXmlInput = BinaryFileSource | Uint8Array | Blob | string;
export type HealthXmlOptions = XmlReadOptions & XmlRecordOptions;
export interface AppleHealthRecordAttributes {
    readonly type: string;
    readonly sourceName: string;
    readonly sourceVersion?: string;
    readonly device?: string;
    readonly creationDate?: string;
    readonly startDate: string;
    readonly endDate: string;
    readonly unit?: string;
    readonly value?: string;
}
export type AppleHealthXmlEvent = {
    readonly kind: 'header';
    readonly attributes: readonly XmlAttribute[];
} | (XmlRecord & {
    readonly kind: 'record';
    readonly attributes: AppleHealthRecordAttributes;
}) | (XmlRecord & {
    readonly kind: 'correlation' | 'workout' | 'activity-summary' | 'other';
});
/** Apple export.xml only (unzip explicitly in the host). Keeps category strings, decimal text, UTC offsets, metadata, workout children and unknown top-level records unchanged. */
export declare function readAppleHealthXml(input: HealthXmlInput, options?: HealthXmlOptions): AsyncGenerator<AppleHealthXmlEvent>;
export interface FitnessXmlPoint {
    readonly latitude?: number;
    readonly longitude?: number;
    readonly altitudeMeters?: number;
    /** Exact ISO source text. No timezone is supplied when absent and no receipt time is substituted. */
    readonly time?: string;
    readonly distanceMeters?: number;
    readonly heartRateBpm?: number;
    readonly cadencePerMinute?: number;
    readonly speedMetersPerSecond?: number;
    readonly powerWatts?: number;
    readonly temperatureCelsius?: number;
}
export type FitnessXmlEvent = XmlRecord & ({
    readonly kind: 'point';
    readonly point: FitnessXmlPoint;
    readonly segmentIndex: number;
    readonly containerIndex: number;
} | {
    readonly kind: 'metadata';
});
/** GPX1.1 points and bounded metadata subtrees. Retains segment/container boundaries and every point's complete raw XML/extensions; no track flattening or time interpolation. Use readXml for arbitrary extension-level events. */
export declare function readGpx(input: HealthXmlInput, options?: HealthXmlOptions): AsyncGenerator<FitnessXmlEvent>;
/** Garmin TCXv2 Trackpoint and lap/metadata records. Core position/HR/cadence and ActivityExtension/v2 speed/power are projected; all other extensions remain in rawXml/node. */
export declare function readTcx(input: HealthXmlInput, options?: HealthXmlOptions): AsyncGenerator<FitnessXmlEvent>;
