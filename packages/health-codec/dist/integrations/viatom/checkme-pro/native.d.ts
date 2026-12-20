import type { ViatomCheckmeProNativeOptions, ViatomCheckmeProNativeConnection } from "./native-types.js";
/** Reviewed manufacturer Pro GATT UUIDs;selection/permissions remain host-owned. Same transport UUIDs do not imply interchangeable payloads. */
export declare const viatomCheckmeProGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** Pro file/control session on the one canonical classic AA/55/CRC/03/04/05 engine.
 * INFO-only startup,explicit six-field identity pins,counter policy and manual clock.
 * No ping-first fallback,clock-before-INFO,07/08/09 measurement commands,resume,retry or live subscription is invented.
 */
export declare function createViatomCheckmePro(input: ViatomCheckmeProNativeOptions): ViatomCheckmeProNativeConnection;
