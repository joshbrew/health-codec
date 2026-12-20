import { type AranetModel, type AranetQuantity } from './types.js';
interface AdvertisementBase {
    readonly batteryPercent: number;
    readonly intervalSeconds: number;
    readonly ageSeconds: number;
    readonly counter: number;
}
export interface Aranet4AdvertisementValues extends AdvertisementBase {
    readonly co2: AranetQuantity<'ppm'>;
    readonly temperature: AranetQuantity<'degC'>;
    readonly pressure: AranetQuantity<'hPa'>;
    readonly humidity: AranetQuantity<'%'>;
    readonly statusCode: number;
}
export interface Aranet2AdvertisementValues extends AdvertisementBase {
    readonly temperature: AranetQuantity<'degC'>;
    readonly humidity: AranetQuantity<'%'>;
    readonly statusBits: number;
    readonly humidityStatus: number;
    readonly temperatureStatus: number;
}
export interface AranetRadiationAdvertisementValues extends AdvertisementBase {
    /** Advertisement's unsigned32 fields,not the GATT unsigned64 counters. */
    readonly doseTotalNSv: number;
    readonly accumulationSeconds: number;
    /** Native unsigned16 nSv/h advertisement rate,not the history10nSv/h word encoding. */
    readonly doseRateNSvPerHour: number;
}
export interface AranetRadonAdvertisementValues extends AdvertisementBase {
    readonly radon: AranetQuantity<'Bq/m3'>;
    readonly pressure: AranetQuantity<'hPa'>;
    readonly statusCode: number;
}
export type AranetAdvertisementValues<M extends AranetModel> = M extends 'aranet4' ? Aranet4AdvertisementValues : M extends 'aranet2' ? Aranet2AdvertisementValues : M extends 'radiation' ? AranetRadiationAdvertisementValues : M extends 'radon-plus' ? AranetRadonAdvertisementValues & {
    readonly temperature: AranetQuantity<'degC'>;
    readonly humidity: AranetQuantity<'%'>;
} : AranetRadonAdvertisementValues;
export interface AranetAdvertisement<M extends AranetModel = AranetModel> {
    readonly model: M;
    readonly manufacturerId: 1794;
    /** Manufacturer payload only:company ID bytes and BLE AD length/type are excluded. */
    readonly raw: Uint8Array;
    readonly flags: {
        readonly raw: number;
        readonly disconnected: boolean;
        readonly calibrationState: number;
        readonly dfuActive: boolean;
        readonly smartHomeEnabled: boolean;
    };
    /** Raw firmware header bytes retained;no inferred cross-generation version numbering. */
    readonly firmwareBytes: Uint8Array;
    readonly values: AranetAdvertisementValues<M> | null;
}
/** Pure manufacturer-payload decode. Requires company0x0702 and explicit model,never a name/length guess.
 * Does not scan,pair,open GATT,start a worker,merge with GATT values or authenticate an advertiser.
 * Aranet4 has no model prefix;other selected Home payloads have explicit1/2/3 tags.
 */
export declare function decodeAranetAdvertisement<M extends AranetModel>(model: M, input: {
    readonly manufacturerId: number;
    readonly data: Uint8Array;
}): AranetAdvertisement<M>;
export {};
