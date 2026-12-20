import type { TelemedChannelDeviceOptions, TelemedChannelInput, TelemedChannelReading, TelemedChannelRecording } from "./channel-types.js";
/** Familiar start(typed selection)/getImaging/getProfile and finite streams. Concrete native readFrame/seek/source tools
 * remain on .api.connection(). No SDK/device/transport selection is inferred from user setup. */
export declare function telemedChannelDevice<Input, P extends TelemedChannelInput>(input: TelemedChannelDeviceOptions<Input, P>): import("../../api/pull.js").PullDeviceDefinition<Input, TelemedChannelRecording<P>, TelemedChannelReading, {
    imaging: {
        read: (c: TelemedChannelRecording<P>) => Promise<TelemedChannelReading>;
        select: (r: TelemedChannelReading) => import("./channel-types.js").TelemedChannelFrame | null;
    };
    profile: {
        read: (c: TelemedChannelRecording<P>) => Promise<TelemedChannelReading>;
        select: (r: TelemedChannelReading) => import("./channel-types.js").TelemedChannelHeader;
    };
}>;
