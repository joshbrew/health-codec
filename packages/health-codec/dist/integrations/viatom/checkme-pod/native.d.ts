import type { ViatomCheckmePodOptions, ViatomCheckmePodConnection } from "./types.js";
export declare const viatomCheckmePodGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** Original pinned Pod demand session. Only reviewed0x20 query and classic file/clock controls;no automatic native start/stop/poll. */
export declare function createViatomCheckmePod(input: ViatomCheckmePodOptions): ViatomCheckmePodConnection;
