import { type AranetModel, type AranetCurrent, type AranetProfile } from './types.js';
export declare const aranetModels: readonly ["aranet4", "aranet2", "radiation", "radon-plus", "radon-one"];
export declare const aranetUuids: Readonly<{
    service: "0000fce0-0000-1000-8000-00805f9b34fb";
    legacyService: string;
    command: string;
    current4: string;
    current4Extended: string;
    currentOther: string;
    state: string;
    totalReadings: string;
    interval: string;
    historyV1: string;
    age: string;
    historyV2: string;
    informationService: "0000180a-0000-1000-8000-00805f9b34fb";
}>;
export declare function aranetProfile<M extends AranetModel>(model: M, service?: 'current' | 'legacy', format?: 'extended' | 'basic', notificationHistory?: boolean): AranetProfile<M>;
/** Selected GATT value layout only (not manufacturer advertisements). Exact lengths and model tags are checked.
 * Wire reference:Anrijs/Aranet4-Python414079c;independent bounded TypeScript decoder,see source.json/NOTICE.
 * Twentieth-degree raw resolution is retained;invalid bits do not become -1 and Plus zeros are not discarded.
 */
export declare function decodeAranetCurrent<M extends AranetModel>(model: M, input: Uint8Array, format?: 'extended' | 'basic'): AranetCurrent<M>;
