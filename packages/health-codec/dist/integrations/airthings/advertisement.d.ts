export type AirthingsAdvertisedModel = 'wave-gen1' | 'wave-mini' | 'wave-plus' | 'wave-radon' | 'wave-enhance-eu' | 'wave-enhance-us' | 'corentium-home2';
export interface AirthingsAdvertisement {
    readonly manufacturerId: 820;
    readonly raw: Uint8Array;
    readonly model: AirthingsAdvertisedModel | null;
    readonly serial: string | null;
    readonly flags: number | null;
    readonly connectivity: 'bluetooth' | 'smartlink' | null;
    /** Coarse native state,not a battery percentage. Unknown/unpopulated stays null. */
    readonly batteryState: 'full' | 'low' | 'limited' | 'stopped' | null;
    readonly shouldPoll: boolean;
    readonly identity: 'advertisement-not-authenticated';
}
/** Pure manufacturer0x0334 payload metadata. No environmental readings,scan loop or mode mutation is inferred. */
export declare function decodeAirthingsAdvertisement(input: {
    readonly manufacturerId: number;
    readonly data: Uint8Array;
}): AirthingsAdvertisement;
