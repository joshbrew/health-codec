import type { HealthFailure, HealthOperationContext, HealthPayload } from '../../api/types.js';
import { readTcx, type HealthXmlInput, type HealthXmlOptions, type FitnessXmlEvent, type FitnessXmlPoint } from '../../files/health-xml.js';
import { readXml } from '../../files/xml.js';
export type TcxDeviceOptions = Omit<HealthXmlOptions, 'signal' | 'allowInternalDoctype'>;
export interface TcxRequest {
    readonly signal?: AbortSignal;
}
export interface TcxSession {
    readonly closed: boolean;
}
export type TcxHeartRatePoint = FitnessXmlPoint & {
    readonly heartRateBpm: number;
};
export type TcxCadencePoint = FitnessXmlPoint & {
    readonly cadencePerMinute: number;
};
export type TcxSpeedPoint = FitnessXmlPoint & {
    readonly speedMetersPerSecond: number;
};
export type TcxPowerPoint = FitnessXmlPoint & {
    readonly powerWatts: number;
};
type Payload<T> = HealthPayload<T, FitnessXmlEvent>;
type Context = HealthOperationContext<TcxSession>;
/** Finite, replayable TCXv2 handle over the existing canonical XML reader.
 * Each getter returns the first matching record; each stream replays from the beginning to checked EOF.
 * One operation at a time. For all fields in one scan, stream activity and dispatch point fields yourself.
 * Exact source time text, missing fields and selected raw XML/extensions are retained; no XSD/clinical validity claim.
 */
export declare function tcxDevice(options?: TcxDeviceOptions): Readonly<{
    id: "tcx";
    transport: 'file';
    /** The same canonical native reader and namespace-aware XML tooling; caller owns input and any raw custom scans. */
    api: Readonly<{
        readTcx: typeof readTcx;
        readXml: typeof readXml;
    }>;
    setup(input: HealthXmlInput): {
        readonly status: 'ready';
        readonly session: TcxSession;
    };
    disconnect(context: Context): void;
    /** FIRST native TCX metadata/point record. Use stream('activity') for a complete single scan. */
    getActivity: (q: TcxRequest | undefined, c: Context) => Promise<HealthFailure | Payload<(import("../../files/xml.js").XmlRecord & {
        readonly kind: 'point';
        readonly point: FitnessXmlPoint;
        readonly segmentIndex: number;
        readonly containerIndex: number;
    }) | (import("../../files/xml.js").XmlRecord & {
        readonly kind: 'metadata';
    })>>;
    /** FIRST point with native HeartRateBpm. Absence is explicit, never synthesized from a course. */
    getHeartRate: (q: TcxRequest | undefined, c: Context) => Promise<HealthFailure | Payload<TcxHeartRatePoint>>;
    /** FIRST point with core TCX Cadence; other cadence extension meanings remain in raw XML. */
    getCadence: (q: TcxRequest | undefined, c: Context) => Promise<HealthFailure | Payload<TcxCadencePoint>>;
    /** FIRST point with the recognized ActivityExtension/v2 Speed field. */
    getSpeed: (q: TcxRequest | undefined, c: Context) => Promise<HealthFailure | Payload<TcxSpeedPoint>>;
    /** FIRST point with the recognized ActivityExtension/v2 Watts field, including zero. */
    getPower: (q: TcxRequest | undefined, c: Context) => Promise<HealthFailure | Payload<TcxPowerPoint>>;
    streams: Readonly<{
        activity: (q: TcxRequest | undefined, c: Context) => AsyncGenerator<Payload<(import("../../files/xml.js").XmlRecord & {
            readonly kind: 'point';
            readonly point: FitnessXmlPoint;
            readonly segmentIndex: number;
            readonly containerIndex: number;
        }) | (import("../../files/xml.js").XmlRecord & {
            readonly kind: 'metadata';
        })>, any, any>;
        heartRate: (q: TcxRequest | undefined, c: Context) => AsyncGenerator<Payload<TcxHeartRatePoint>, any, any>;
        cadence: (q: TcxRequest | undefined, c: Context) => AsyncGenerator<Payload<TcxCadencePoint>, any, any>;
        speed: (q: TcxRequest | undefined, c: Context) => AsyncGenerator<Payload<TcxSpeedPoint>, any, any>;
        power: (q: TcxRequest | undefined, c: Context) => AsyncGenerator<Payload<TcxPowerPoint>, any, any>;
    }>;
}>;
export {};
