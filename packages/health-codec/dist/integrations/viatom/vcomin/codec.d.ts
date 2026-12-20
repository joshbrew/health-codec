import type { ViatomVcominFrame, ViatomVcominData } from "./types.js";
/** Exact reviewed SDK21 report size/header;shared bounded framer with separate AD5 policy. */
export declare function createViatomVcominDecoder(): {
    readonly bufferedBytes: number;
    reset(): void;
    finish(): {
        frames: number;
    };
    push(input: Uint8Array): readonly ViatomVcominFrame[];
};
/** Preserve every field,including the HR byte the SDK reads/logs but does not publish. */
export declare function decodeViatomVcominData(frame: ViatomVcominFrame): ViatomVcominData;
