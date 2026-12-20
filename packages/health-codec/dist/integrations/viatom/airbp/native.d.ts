import type { ViatomAirBpOptions, ViatomAirBpConnection } from "./types.js";
export declare const viatomAirBpGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotAirBp(input: ViatomAirBpOptions): ViatomAirBpOptions;
/** Selected read-only AirBP. E1-only setup,passive bounded pressure/state/result queue;explicit E4/00 queries.
 * No SDK time sync,start/test/stop/deflate/config/reset commands,autonomous polling,replay or background acquisition.
 */
export declare function createViatomAirBp(input: ViatomAirBpOptions): ViatomAirBpConnection;
