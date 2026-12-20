import { type EyeLinkBatch, type EyeLinkConnection, type EyeLinkProfile, type EyeLinkSourceOptions } from "./types.js";
type Reading = EyeLinkBatch | {
    readonly profile: EyeLinkProfile;
};
declare const samples: (r: Reading) => EyeLinkBatch<"sample"> | undefined;
/** Host-supplied ordered PyLink getter snapshots. One exclusive reader; no background polling/prefetch.
 * getGaze/getPupil consume new sample batches;getEvents consumes events/raw records. Other kinds stay
 * in the unchanged raw batch. Concurrent consumers reject; use one mixed native reader to retain all records.
 * .api.connection() retains the precise injected native type and its host-specific tools.
 */
export declare function eyeLinkSourceDevice<C extends EyeLinkConnection>(options: EyeLinkSourceOptions<C>): import("../../api/pull.js").PullDeviceDefinition<Record<string, never>, C, Reading, {
    gaze: {
        read: (c: C) => Promise<Reading | null>;
        select: typeof samples;
    };
    pupil: {
        read: (c: C) => Promise<Reading | null>;
        select: (r: Reading) => {
            source: Readonly<import("../../core/source.js").SourceIdentity>;
            clock: {
                readonly unit: "ms";
                readonly epoch: null;
                readonly domain: "eyelink-tracker";
            };
            unit: "native-arbitrary";
            records: {
                sequence: number;
                time: import("./types.js").EyeLinkTime;
                left: number | null;
                right: number | null;
                flags: number;
                status: number;
            }[];
        } | undefined;
    };
    events: {
        read: (c: C) => Promise<Reading | null>;
        select: (r: Reading) => EyeLinkBatch<Exclude<keyof typeof import("./schema.js").eyeLinkSchemas, "sample">> | undefined;
    };
    profile: {
        read: (c: C) => Promise<Reading>;
        select: (r: Reading) => EyeLinkProfile | undefined;
    };
}>;
export {};
