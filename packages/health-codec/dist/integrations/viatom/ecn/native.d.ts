import type { ViatomEcnOptions, ViatomEcnConnection, ViatomEcnStreamOptions, ViatomEcnStreamConnection } from "./types.js";
export declare const viatomEcnGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
type Options = ViatomEcnOptions | ViatomEcnStreamOptions;
/** Snapshot routing/startup policy before opening. Demand and explicit push remain mutually exclusive contracts. */
export declare function snapshotEcnOptions<O extends Options>(input: O): O;
/** Read-only ECN110 demand facade. Startup state03 only; no acquisition controls or background task. */
export declare function createViatomEcn(input: ViatomEcnOptions): ViatomEcnConnection;
/** Explicit ECN110 push/control facade; start writes only by startup opt-in or named control methods. */
export declare function createViatomEcnStream(input: ViatomEcnStreamOptions): ViatomEcnStreamConnection;
export {};
