import { type NeonStreamDescriptor } from "./models.js";
export interface NeonAacAudioSpecificConfig {
    readonly audioObjectType: 2;
    readonly codec: "mp4a.40.2";
    readonly sampleRate: number;
    readonly samplingFrequencyIndex: number;
    readonly channelConfiguration: number;
    readonly channels: number;
    readonly frameSamples: 960 | 1024;
    /** Explicit optional sync extension disables SBR;undefined means it was not signaled. Enabled SBR is unsupported. */
    readonly signaledSbr: false | undefined;
    /** Owned exact ASC;not an ADTS header or an AAC frame. */
    readonly description: Uint8Array;
}
/** Independent bounded AAC-LC AudioSpecificConfig reader. Explicit frequency and channel configurations1–7 supported.
 * Accepts the standard optional SBR-disabled sync extension. PCE,enabled HE/SBR/PS,core dependence and other extensions reject.
 */
export declare function readNeonAacAudioSpecificConfig(input: Uint8Array): NeonAacAudioSpecificConfig;
export interface NeonAacConfiguration extends NeonAacAudioSpecificConfig {
    readonly mode: "AAC-hbr";
    readonly clockRate: number;
    readonly durationTicks: 960 | 1024;
    readonly sizeLength: 13;
    readonly indexLength: 3;
    readonly indexDeltaLength: 3;
    /** Decimal MPEG4 profile-level-id as signaled;not inferred decoder support. */
    readonly profileLevelId: number;
    /** Case-folded names,original trimmed values;complete original fmtp remains in raw descriptor. */
    readonly attributes: Readonly<Record<string, string>>;
}
/** Explicit non-interleaved RFC3640 AAC-hbr/AAC-LC subset. No fixed Neon sample-rate/channel assumptions.
 * Clock must equal the ASC sample rate in this implementation. Optional nonzero timing/auxiliary/interleave fields reject.
 */
export declare function parseNeonAacConfiguration(descriptor: NeonStreamDescriptor): NeonAacConfiguration;
