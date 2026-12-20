import type { ViatomBp2wNativeOptions, ViatomBp2wConnection } from "./types.js";
export declare const viatomBp2wGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotBp2w(input: ViatomBp2wNativeOptions): ViatomBp2wNativeOptions;
/** Selected plaintext native BP2W:INFO-only setup,explicit demand/config/list/download. No SDK time sync,measurement control or autonomous polling. */
export declare function createViatomBp2w(input: ViatomBp2wNativeOptions): ViatomBp2wConnection;
