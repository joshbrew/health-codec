import type { ViatomAd5SessionOptions, ViatomAd5SessionProfile, ViatomAd5ProfileMetadata, ViatomAd5Connection } from "./types.js";
export declare function snapshotAd5Session<O extends ViatomAd5SessionOptions & {
    readonly profile: string;
}>(input: O, expectedProfile: string): O;
/** Shared selected-profile engine;literal device policy owns transport/metadata. */
export declare function createAd5Session<const P extends ViatomAd5SessionProfile>(input: ViatomAd5SessionOptions & {
    readonly profile: P["profile"];
}, policy: P): ViatomAd5Connection<ViatomAd5ProfileMetadata<P>>;
