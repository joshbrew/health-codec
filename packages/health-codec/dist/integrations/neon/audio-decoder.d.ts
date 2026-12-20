import type { HealthPayload } from "../../api/types.js";
import { type SourceIdentity } from "../../core/index.js";
import { NeonError, type NeonReading, type NeonStreamDescriptor } from "./models.js";
import { type NeonAacOptions, type NeonAacResult, type NeonAacDiscardReason, type NeonAacStats } from "./aac.js";
/** Structural WebCodecs surface,also usable by an explicitly supplied Node host. No backend import. */
export interface NeonDecodedAudioData {
    readonly timestamp: number;
    readonly duration: number;
    readonly sampleRate: number;
    readonly numberOfChannels: number;
    readonly numberOfFrames: number;
    readonly format: string | null;
    copyTo(destination: Float32Array, options: {
        planeIndex: number;
        format: "f32-planar";
    }): void;
    close(): void;
}
export interface NeonAudioChunkInit {
    readonly type: "key";
    readonly timestamp: number;
    readonly duration: number;
    readonly data: Uint8Array;
}
export interface NeonAudioChunkConstructor {
    new (init: NeonAudioChunkInit): object;
}
export interface NeonAudioDecoderConstructor {
    new (init: {
        output: (data: NeonDecodedAudioData) => void;
        error: (error: unknown) => void;
    }): {
        configure(config: {
            codec: string;
            description: Uint8Array;
            sampleRate: number;
            numberOfChannels: number;
        }): void;
        decode(chunk: object): void;
        flush(): Promise<void>;
        close(): void;
    };
}
/** Exact encoded interpretation is retained with its original RTP/UTC evidence. */
export interface NeonAudioInput {
    readonly encoded: NeonAacResult & {
        readonly data: Extract<NeonAacResult["data"], {
            kind: "access-units";
        }>;
    };
    readonly unitIndex: number;
    /** Signed unwrapped sample ticks from this generation's first AU. Not UTC. */
    readonly relativeRtpTicks: bigint;
    /** floor(relativeRtpTicks*1e6/ASC.sampleRate),not capture time. */
    readonly decoderTimestampUs: number;
    readonly decoderGeneration: number;
}
export interface NeonAudioContribution {
    readonly input: NeonAudioInput;
    readonly offsetFrames: number;
    readonly frames: number;
    /** Undefined for an explicit unrepresented-input report. */
    readonly outputOffsetFrames: number | undefined;
}
export interface NeonAudioRaw {
    readonly source: Readonly<SourceIdentity>;
    readonly descriptor: NeonStreamDescriptor;
    /** Native packet/clock journal. PCM contributions point to individual AUs within these results. */
    readonly encoded: readonly NeonAacResult[];
    readonly contributions: readonly NeonAudioContribution[];
}
export type NeonAudioOutput = {
    readonly kind: "pcm";
    readonly sensor: "audio";
    readonly format: "f32-planar";
    /** Owned,one Float32Array per channel;no resampling,normalization,playback or hidden priming trim. */
    readonly planes: readonly Float32Array[];
    readonly sampleRate: number;
    readonly channels: number;
    readonly frames: number;
    /** Native AudioData presentation timing;relative to the decoder generation,never substituted for UTC. */
    readonly decoderTimestampUs: number;
    readonly decoderDurationUs: number;
    readonly decoderGeneration: number;
    readonly nativeFormat: string;
} | {
    readonly kind: "discard";
    readonly sensor: "audio";
    readonly reason: NeonAacDiscardReason | "decoder-unrepresented";
    /** Only for decoder-unrepresented. Could be priming,trimming or backend omission;cause is not inferred. */
    readonly frames: number | undefined;
};
export type NeonAudioResult = HealthPayload<NeonAudioOutput, NeonAudioRaw>;
export interface NeonAudioDecoderOptions extends NeonAacOptions {
    /** Serialized credit,including discard reports. Native resources are closed before calling the consumer. */
    readonly onResult: (result: NeonAudioResult, signal: AbortSignal) => void | Promise<void>;
    /** Default32,max256 AUs across codec delay and consumer credit. */ readonly maxPendingUnits?: number;
    /** Default8MiB,max64MiB conservative encoded/RTP retention budget. */ readonly maxPendingBytes?: number;
    /** Default32,max256 queued PCM/discard deliveries,including the active callback. */ readonly maxPendingOutputs?: number;
    /** Default8MiB,max64MiB PCM retained through consumer credit. */ readonly maxPendingPcmBytes?: number;
    /** Default4MiB,max64MiB per native PCM block. */ readonly maxOutputBytes?: number;
    /** Default10s,max120s per operation and per admitted AU through final consumer credit,even while idle. */ readonly timeoutMs?: number;
    readonly signal?: AbortSignal;
    /** Looked up lazily on first complete AAC AU;missing host support rejects without installing anything. */
    readonly AudioDecoder?: NeonAudioDecoderConstructor;
    readonly EncodedAudioChunk?: NeonAudioChunkConstructor;
}
export interface NeonAudioDecoderStats {
    readonly depacketizer: NeonAacStats;
    readonly submittedUnits: number;
    readonly deliveredBlocks: number;
    readonly deliveredFrames: number;
    readonly unrepresentedFrames: number;
    readonly pendingUnits: number;
    readonly pendingBytes: number;
    readonly pendingOutputs: number;
    readonly pendingPcmBytes: number;
    readonly decoderGenerations: number;
}
export interface NeonAudioDecoder {
    readonly closed: boolean;
    readonly error: NeonError | undefined;
    /** Admits snapshotted native data;resolution does not imply native codec output. One operation at a time. */
    push(reading: NeonReading<"audio">, request?: {
        readonly signal?: AbortSignal;
    }): Promise<void>;
    expire(request?: {
        readonly signal?: AbortSignal;
    }): Promise<void>;
    /** Flush once,report all input not represented by PCM,await consumer credit,then close. */
    finish(request?: {
        readonly signal?: AbortSignal;
    }): Promise<void>;
    /** Release this helper only;does not stop the microphone/upstream session. */ close(): void;
    stats(): NeonAudioDecoderStats;
}
/** Opt-in AAC-LC→PCM streaming coordinator. Split/grouped/primed outputs are correlated on the sample timeline.
 * Gaps drain and replace the codec;no cross-gap concealment,silence synthesis,per-AU flush or UTC inference.
 * Run in your acquisition/module worker. A stalled backend/consumer fails at the explicit retention/deadline bounds.
 */
export declare function createNeonAudioDecoder(input: NeonAudioDecoderOptions): NeonAudioDecoder;
