import { createClassicCheckme } from "../checkme/classic.js";
import { type ViatomPulsebitModel } from "./types.js";
import type { ViatomPulsebitNativeOptions, ViatomPulsebitNativeConnection, ViatomPulsebitNativeMetadata } from "./native-types.js";
export declare const viatomPulsebitGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
export declare function snapshotPulsebitNative<N extends ViatomPulsebitModel>(input: ViatomPulsebitNativeOptions<N>): ViatomPulsebitNativeOptions<N>;
export declare function pulsebitNativeMetadata<N extends ViatomPulsebitModel>(model: N, metadata: ReturnType<ReturnType<typeof createClassicCheckme>["tools"]["metadata"]>): ViatomPulsebitNativeMetadata<N>;
/** One canonical classic command/file/lifetime engine;startup reads pinned INFO only. No SDK,automatic clock sync,live poll,user-prefix guessing,resume or background task. */
export declare function createViatomPulsebit<const N extends ViatomPulsebitModel>(input: ViatomPulsebitNativeOptions<N>): ViatomPulsebitNativeConnection<N>;
