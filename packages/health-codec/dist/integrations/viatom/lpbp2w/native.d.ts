import type { ViatomLpBp2wNativeOptions, ViatomLpBp2wConnection } from "./types.js";
export declare const viatomLpBp2wGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotLpBp2w(input: ViatomLpBp2wNativeOptions): ViatomLpBp2wNativeOptions;
/** Selected plaintext native LP-BP2W. Setup reads E1 only;no SDK clock/WiFi writes or automatic polling.
 * Shared bounded A5 session,exclusive native link,acknowledged F4 on index/file downloads.
 */
export declare function createViatomLpBp2w(input: ViatomLpBp2wNativeOptions): ViatomLpBp2wConnection;
