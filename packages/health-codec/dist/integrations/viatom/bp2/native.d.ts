import type { ViatomBp2NativeOptions, ViatomBp2Connection } from "./native-types.js";
export declare const viatomBp2Gatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** Internal definition-time snapshot;shared by native/common factories so later caller mutation cannot retarget a device. */
export declare function snapshotBp2Native(input: ViatomBp2NativeOptions): ViatomBp2NativeOptions;
/** Selected BP2 read-only demand session on the canonical shared A5 lifecycle;no automatic poll/measurement controls. */
export declare function createViatomBp2(input: ViatomBp2NativeOptions): ViatomBp2Connection;
