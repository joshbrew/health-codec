import type { ViatomEcgOptions, ViatomEcgConnection, ViatomEcgFamily } from "./types.js";
/** Read-only demand-driven ECG/monitor sessions over one canonical envelope/transport/lifecycle. No SDK,clock sync,automatic polling or measurement control. */
export declare function createViatomEcg<const F extends ViatomEcgFamily>(input: ViatomEcgOptions<F> & {
    readonly family: F;
}): ViatomEcgConnection<F>;
