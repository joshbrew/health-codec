import type { CloudProvider, CloudRatePolicy } from '../../../cloud/types.js';
import type { AirthingsCloudMode, AirthingsCloudClientOptions } from './common.js';
import type { AirthingsClientCredentials } from './auth.js';
export interface AirthingsCloudProviderBase {
    readonly accountId: string;
    readonly clientCredentials?: AirthingsClientCredentials;
    /** Default fifteen minutes. This is host policy,not the device sampling rate. */
    readonly minimumSyncIntervalMs?: number;
    /**1..1000,default100;one upstream page per engine job. */
    readonly maxPagesPerCycle?: number;
    /** May only tighten the documented app quota. Multi-process hosts must share their durable store. */
    readonly rate?: CloudRatePolicy;
}
export interface AirthingsConsumerProviderOptions extends AirthingsCloudProviderBase {
    readonly serialNumbers: readonly string[];
    readonly unit?: 'metric' | 'imperial';
}
export declare const airthingsBusinessHistoryCollections: readonly ["samples", "hourlyRadon", "mold", "virusRisk", "occupancy", "ventilation", "battery"];
export interface AirthingsBusinessFeed {
    readonly metric: string;
    readonly serialNumber: string;
    readonly collection: 'latestSamples' | typeof airthingsBusinessHistoryCollections[number];
    /** Required for historical feeds;UTC epoch milliseconds,including0. */
    readonly historyStartMs?: number;
    readonly windowMs?: number;
    readonly overlapMs?: number;
}
export interface AirthingsBusinessProviderOptions extends AirthingsCloudProviderBase {
    readonly feeds: readonly AirthingsBusinessFeed[];
}
/** Shared checkpoint/quota logic only;native route tables remain in their selected entry. */
export declare function airthingsCloudProvider(mode: AirthingsCloudMode, input: AirthingsConsumerProviderOptions | AirthingsBusinessProviderOptions, clientFactory: (options: AirthingsCloudClientOptions) => object): CloudProvider;
