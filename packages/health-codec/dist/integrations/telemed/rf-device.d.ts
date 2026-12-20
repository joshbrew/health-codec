import type { TelemedChannelInput } from "./channel-types.js";
import type { TelemedRfDeviceOptions, TelemedRfRecording, TelemedRfReading } from "./rf-types.js";
/** Familiar finite imaging/profile access for changing RF/IQ records. Host-selected format/clock label cannot
 * be replaced by read requests. Native seek/positional scans and concrete source tools remain on .api.connection(). */
export declare function telemedRfDevice<Input, P extends TelemedChannelInput>(input: TelemedRfDeviceOptions<Input, P>): import("../../api/pull.js").PullDeviceDefinition<Input, TelemedRfRecording<P>, TelemedRfReading, {
    imaging: {
        read: (c: TelemedRfRecording<P>) => Promise<TelemedRfReading>;
        select: (r: TelemedRfReading) => import("./rf-types.js").TelemedRfFrame | null;
    };
    profile: {
        read: (c: TelemedRfRecording<P>) => Promise<TelemedRfReading>;
        select: (r: TelemedRfReading) => import("./rf-types.js").TelemedRfFileHeader;
    };
}>;
