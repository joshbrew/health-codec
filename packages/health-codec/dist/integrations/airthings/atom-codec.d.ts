import type { AirthingsAtomModel, AirthingsAtomPath, AirthingsAtomWire, AirthingsAtomCurrent, AirthingsAtomConnectivity, AirthingsAtomProfile } from './atom-types.js';
export declare const airthingsAtomModels: readonly ["wave-enhance-eu", "wave-enhance-us", "corentium-home2"];
export declare const airthingsAtomUuids: Readonly<{
    command: "b42eb73a-ade7-11e4-89d3-123b93f75cba";
    notify: "b42ebc9e-ade7-11e4-89d3-123b93f75cba";
}>;
export declare function airthingsAtomProfile<M extends AirthingsAtomModel>(model: M, service: string): AirthingsAtomProfile<M>;
/** Correlation token is two bytes,not an authentication mechanism or checksum. No write-fragment protocol invented. */
export declare function encodeAirthingsAtomRequest(path: AirthingsAtomPath, token: Uint8Array): Uint8Array;
/** Out-of-order fragments,including continuations before the first;strict duplicates,IDs and aggregate bounds. */
export declare function airthingsAtomAssembler(): (input: Uint8Array) => AirthingsAtomWire | null;
export declare function decodeAirthingsAtomConnectivity(wire: AirthingsAtomWire, token: Uint8Array): AirthingsAtomConnectivity;
/** Exact selected native fields plus original Map/message/fragments. Unknown sensor entries are retained. */
export declare function decodeAirthingsAtomCurrent<M extends AirthingsAtomModel>(model: M, wire: AirthingsAtomWire, token: Uint8Array): AirthingsAtomCurrent<M>;
