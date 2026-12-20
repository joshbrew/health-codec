import type { ViatomCheckmeLeNativeOptions, ViatomCheckmeLeNativeConnection } from "./native-types.js";
import type { ViatomCheckmeLeLogKind } from "./types.js";
export declare const viatomCheckmeLeGatt: Readonly<{
    service: "14839ac4-7d7e-415c-9a42-167340cf2339";
    command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
    response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
    maxWriteBytes: 20;
    maxNotifyBytes: 65536;
}>;
/** Explicit known list filename;does not infer recording names from civil dates. */
export declare function viatomCheckmeLeLogName(kind: ViatomCheckmeLeLogKind): string;
export declare const snapshotCheckmeLeNative: (input: ViatomCheckmeLeNativeOptions) => ViatomCheckmeLeNativeOptions;
/** Selected pinned Checkme LE session. Shared classic lifecycle;LE file schemas stay in this folder. */
export declare function createViatomCheckmeLe(input: ViatomCheckmeLeNativeOptions): ViatomCheckmeLeNativeConnection;
