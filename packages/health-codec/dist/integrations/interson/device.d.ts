import type { IntersonRfFormat } from "./types.js";
import type { IntersonRfSource, IntersonRfDeviceOptions, IntersonRfConnection, IntersonRfReading, IntersonSourceNative } from "./source-types.js";
/** Familiar imaging/profile handles for one host-selected RF source. Starts only the supplied opener,
 * never discovers a USB device or runs SDK controls. Native host tools remain concrete on .api.connection().api.source(). */
export declare function intersonRfDevice<Input, const F extends IntersonRfFormat, S extends IntersonRfSource<F>>(input: IntersonRfDeviceOptions<Input, F, S>): import("../../api/pull.js").PullDeviceDefinition<Input, IntersonRfConnection<F, S>, IntersonRfReading<F, IntersonSourceNative<S>>, {
    imaging: {
        read: (c: IntersonRfConnection<F, S>) => Promise<IntersonRfReading<F, IntersonSourceNative<S>> | null>;
        select: (r: IntersonRfReading<F, IntersonSourceNative<S>>) => Extract<import("./types.js").IntersonRfBase & {
            readonly format: "seemore-sdk1-rf";
            readonly lines: 241;
            readonly shape: readonly [241, 2048];
        }, {
            format: F;
        }> | Extract<import("./types.js").IntersonRfBase & {
            readonly format: "simpli-array-sdk2-rf";
            readonly lines: 127;
            readonly shape: readonly [127, 2048];
        }, {
            format: F;
        }> | null | undefined;
    };
    events: {
        read: (c: IntersonRfConnection<F, S>) => Promise<IntersonRfReading<F, IntersonSourceNative<S>> | null>;
        select: (r: IntersonRfReading<F, IntersonSourceNative<S>>) => IntersonRfReading<F, IntersonSourceNative<S>>;
    };
    profile: {
        readerKey: string;
        read: (c: IntersonRfConnection<F, S>) => Promise<IntersonRfReading<F, IntersonSourceNative<S>>>;
        select: (r: IntersonRfReading<F, IntersonSourceNative<S>>) => import("./source-types.js").IntersonRfProfile<F>;
    };
}>;
