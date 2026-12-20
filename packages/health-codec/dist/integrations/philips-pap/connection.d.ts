import type { PhilipsPrs1Selector, PhilipsPrs1DeviceOptions, PhilipsPrs1Metadata, PhilipsPrs1Reading } from "./types.js";
/** One canonical selected PRS1 parser/owner. Body projections run inside the same deadline/abort/exclusive operation as CRC. */
export declare function ownedPrs1Connection<Input, const S extends PhilipsPrs1Selector, R>(input: Input, inputOptions: PhilipsPrs1DeviceOptions<Input, S>, signal: AbortSignal, project: (reading: PhilipsPrs1Reading<S>) => R, validate?: (metadata: PhilipsPrs1Metadata<S>) => void): Readonly<{
    ready: Promise<void>;
    readonly closed: boolean;
    metadata: () => PhilipsPrs1Metadata<S>;
    read: () => Promise<R>;
    close: () => Promise<{
        readonly forced: boolean;
    }>;
}>;
