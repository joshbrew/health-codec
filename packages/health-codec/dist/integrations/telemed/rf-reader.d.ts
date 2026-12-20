import type { TelemedChannelInput } from "./channel-types.js";
import type { TelemedRfOptions, TelemedRfDeviceOptions, TelemedRfRecording } from "./rf-types.js";
/** Native variable-record reader;one shared owned-file owner,one initial header,no frame/index cache. */
export declare function connectTelemedRf<Input, P extends TelemedChannelInput>(input: Input, configuration: TelemedRfDeviceOptions<Input, P>, signal: AbortSignal): Promise<TelemedRfRecording<P>>;
/** Select tagged native RF files by magic;untagged RF must be requested explicitly. No scanner/path/format fallback. */
export declare function openTelemedRf<P extends TelemedChannelInput>(input: P, options?: TelemedRfOptions): Promise<TelemedRfRecording<P>>;
