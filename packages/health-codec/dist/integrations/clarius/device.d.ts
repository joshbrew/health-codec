import type { ClariusRawDeviceOptions, ClariusRawKind, ClariusRawReading, ClariusRawRecording, ClariusRawInput } from "./types.js";
/** start(typed host setup)→getImaging/getProfile→disconnect. Zero-frame files terminate explicitly.
 * .api.connection() retains seek/readFrame,raw header bytes and the selected range source.
 * Stream demand advances one frame;there is no replay timer,filtering or scan conversion. */
export declare function clariusRawDevice<Input, const K extends ClariusRawKind = "native", P extends ClariusRawInput = ClariusRawInput>(input: ClariusRawDeviceOptions<Input, K, P>): import("../../api/pull.js").PullDeviceDefinition<Input, ClariusRawRecording<K, P>, ClariusRawReading<K>, {
    imaging: {
        read: (c: ClariusRawRecording<K, P>) => Promise<ClariusRawReading<K>>;
        select: (r: ClariusRawReading<K>) => import("./types.js").ClariusRawFrame<K> | null;
    };
    profile: {
        read: (c: ClariusRawRecording<K, P>) => Promise<ClariusRawReading<K>>;
        select: (r: ClariusRawReading<K>) => import("./types.js").ClariusRawHeader;
    };
}>;
