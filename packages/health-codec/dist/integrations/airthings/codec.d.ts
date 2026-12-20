import { type AirthingsWaveModel, type AirthingsPackedModel, type AirthingsCurrent, type AirthingsGen1Field, type AirthingsGen1Result, type AirthingsGen1Services, type AirthingsProfile } from './types.js';
export declare const airthingsWaveModels: readonly ["wave-gen1", "wave-mini", "wave-plus", "wave-radon"];
export declare const airthingsUuids: Readonly<{
    informationService: string;
    model: string;
    serial: string;
    firmware: string;
    hardware: string;
    manufacturer: string;
    gen1Service: string;
    miniService: string;
    plusService: string;
    radonService: string;
    miniData: string;
    plusData: string;
    radonData: string;
}>;
export declare const airthingsGen1Characteristics: Readonly<{
    temperature: string;
    humidity: string;
    radonShortTerm: string;
    radonLongTerm: string;
    calendar: string;
    lightMotion: string;
}>;
export declare function airthingsProfile<M extends AirthingsWaveModel>(model: M, services?: AirthingsGen1Services): AirthingsProfile<M>;
/** Exact20-byte selected Wave layouts. Wave Mini has no inferred version header;Plus/Radon require known version1.
 * Native unsigned/signed/centikelvin distinctions and firmware missing-humidity temperature dependency survive.
 */
export declare function decodeAirthingsCurrent<M extends AirthingsPackedModel>(model: M, input: Uint8Array): AirthingsCurrent<M>;
/** Gen1 is multi-characteristic. Calendar remains raw fields;light is relative percent,motion a unitless byte code. */
export declare function decodeAirthingsGen1<F extends AirthingsGen1Field>(field: F, input: Uint8Array): AirthingsGen1Result<F>;
