import type { TelemedChannelInput, TelemedChannelOptions, TelemedChannelDeviceOptions, TelemedChannelRecording } from "./channel-types.js";
/** Internal owned input workflow shared by direct/common use. Two bounded header reads during setup;no frame prefetch. */
export declare function connectTelemedChannel<Input, P extends TelemedChannelInput>(input: Input, configuration: TelemedChannelDeviceOptions<Input, P>, signal: AbortSignal): Promise<TelemedChannelRecording<P>>;
/** Browser-native finite CH0001 playback. Blob/range sources load only the header during setup and one frame per demand.
 * Direct custom sources remain host-owned;use the common opener's close receipt to own an external file handle. */
export declare function openTelemedChannel<P extends TelemedChannelInput>(input: P, options?: TelemedChannelOptions): Promise<TelemedChannelRecording<P>>;
