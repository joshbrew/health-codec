import type { Json } from "../../../cloud/types.js";
import type { SourceIdentity } from "../../../core/index.js";
/** Native sender text. An absent UTC offset is not interpreted in the host's timezone. */
export type AirthingsPushTime = string;
export interface AirthingsPushSample {
    readonly serialNumber: string;
    readonly recorded: AirthingsPushTime;
    readonly temp?: number | null;
    readonly humidity?: number | null;
    readonly co2?: number | null;
    readonly tvoc?: number | null;
    readonly pressure?: number | null;
    readonly pressureDifference?: number | null;
    readonly radonShortTermAvg?: number | null;
    readonly pm1?: number | null;
    readonly pm25?: number | null;
    readonly pm10?: number | null;
    readonly light?: number | null;
    readonly lux?: number | null;
    readonly soundLevelA?: number | null;
    readonly rssi?: number | null;
    readonly batteryPercentage?: number | null;
    /** Native field names/units are retained,including radon vs radonShortTermAvg and voc vs tvoc. */
    readonly sensorUnits?: Readonly<Record<string, string | null>>;
    readonly ratings?: Readonly<Record<string, string | null>>;
    readonly deviceName?: string | null;
    readonly locationName?: string | null;
}
export interface AirthingsHubDevice {
    /** Manufacturer example uses epoch seconds;field table also lists ISO text. Neither is silently converted. */
    readonly lastSeen?: number | string | null;
    readonly rssi?: number | null;
    readonly type?: string | null;
    readonly productName?: string | null;
}
export interface AirthingsPushMetadata {
    readonly serialNumber: string;
    readonly recorded: AirthingsPushTime;
    readonly lastSeenDevices?: readonly string[];
    readonly devices?: Readonly<Record<string, AirthingsHubDevice>>;
    readonly connectionType?: string | null;
    readonly deviceName?: string | null;
    readonly locationName?: string | null;
}
export type AirthingsPublisherKind = "sample" | "metadata";
export type AirthingsPublisherMessage<K extends AirthingsPublisherKind = AirthingsPublisherKind> = K extends "sample" ? AirthingsPushSample : AirthingsPushMetadata;
export interface AirthingsDecodedPush<Message> {
    readonly message: Message;
    readonly raw: Uint8Array;
    readonly retainedBytes: number;
}
export interface AirthingsPublisherReading<K extends AirthingsPublisherKind = AirthingsPublisherKind> extends AirthingsDecodedPush<AirthingsPublisherMessage<K>> {
    readonly kind: K;
    readonly source: Readonly<SourceIdentity>;
    readonly receivedTimeMs: number;
    readonly sequence: number;
    readonly topic: string;
    readonly packet: {
        readonly qos: 0;
        readonly retain: boolean;
        readonly dup: boolean;
    };
}
export interface AirthingsPushQuantity {
    readonly present: boolean;
    readonly value: number | null | undefined;
    readonly unit: string | null | undefined;
    readonly recorded: string;
}
export declare const airthingsWebhookTypes: Readonly<{
    readonly sample: "airthings-webhook-cloudevent-sample-feed";
    readonly metadata: "airthings-webhook-cloudevent-hub-meta-data-feed";
    readonly mold: "airthings-webhook-cloudevent-mold-sample-feed";
    readonly virusRisk: "airthings-webhook-cloudevent-virus-risk-sample-feed";
    readonly hourlyRadon: "airthings-webhook-cloudevent-hourly-radon-sample-feed";
    readonly occupancy: "airthings-webhook-cloudevent-occupancy-sample-feed";
    readonly ventilation: "airthings-webhook-cloudevent-ventilation-sample-feed";
}>;
export type AirthingsWebhookType = (typeof airthingsWebhookTypes)[keyof typeof airthingsWebhookTypes];
export interface AirthingsVirtualPush {
    readonly serialNumber: string;
    readonly recorded: AirthingsPushTime;
    readonly sensorUnits?: Readonly<Record<string, string | null>>;
    readonly ratings?: Readonly<Record<string, string | null>>;
}
export interface AirthingsMoldPush extends AirthingsVirtualPush {
    readonly mold?: number | null;
}
export interface AirthingsVirusPush extends AirthingsVirtualPush {
    readonly virusRisk?: number | null;
}
export interface AirthingsRadonPush extends AirthingsVirtualPush {
    readonly hourlyRadon?: number | null;
}
export interface AirthingsOccupancyPush extends AirthingsVirtualPush {
    readonly occupants?: number | null;
    readonly occupantsLower?: number | null;
    readonly occupantsUpper?: number | null;
}
export interface AirthingsVentilationPush extends AirthingsVirtualPush {
    readonly airflow?: number | null;
    readonly airExchangeRate?: number | null;
}
export interface AirthingsWebhookData {
    "airthings-webhook-cloudevent-sample-feed": AirthingsPushSample;
    "airthings-webhook-cloudevent-hub-meta-data-feed": AirthingsPushMetadata;
    "airthings-webhook-cloudevent-mold-sample-feed": AirthingsMoldPush;
    "airthings-webhook-cloudevent-virus-risk-sample-feed": AirthingsVirusPush;
    "airthings-webhook-cloudevent-hourly-radon-sample-feed": AirthingsRadonPush;
    "airthings-webhook-cloudevent-occupancy-sample-feed": AirthingsOccupancyPush;
    "airthings-webhook-cloudevent-ventilation-sample-feed": AirthingsVentilationPush;
}
export type AirthingsWebhookEnvelope<T extends AirthingsWebhookType = AirthingsWebhookType> = {
    [K in T]: {
        readonly id: string;
        readonly type: K;
        readonly source: string;
        readonly dataContentType: "application/json";
        readonly labels?: Readonly<Record<string, Json>>;
        readonly data: readonly AirthingsWebhookData[K][];
        readonly time: AirthingsPushTime;
        readonly specVersion: "0.2";
    };
}[T];
export interface AirthingsWebhookHint {
    readonly event: AirthingsWebhookEnvelope;
    readonly raw: Uint8Array;
    readonly fingerprint: string;
    readonly authentication: "configured-static-header";
    readonly signedFreshness: false;
    readonly hintOnly: true;
}
