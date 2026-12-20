import { type SourceIdentity } from '../../core/index.js';
import type { SignalBlock } from '../../processing/processor.js';
import { decodeBitalinoState } from './codec.js';
import type { BitalinoChannel, BitalinoModel } from './codec.js';
/** A fresh, exclusively owned duplex byte port. read/close must support cancellation; one read and one write may overlap for shutdown. */
export interface BitalinoPort {
    readonly ready: Promise<void>;
    readonly closed: boolean;
    read(): Promise<{
        readonly bytes: Uint8Array;
        readonly receivedTimeMs: number;
    }>;
    write(bytes: Uint8Array): Promise<void>;
    close(): Promise<{
        readonly forced: boolean;
    }>;
}
export interface BitalinoBatch {
    readonly source: SourceIdentity;
    readonly sequence: number;
    readonly sampleRateHz: 1 | 10 | 100 | 1000;
    /** Number of received samples since this connection began. Not a device timestamp or exact loss-corrected acquisition index. */
    readonly firstReceivedSampleIndex: number;
    /** Receipt time of the final contributing transport chunk, not acquisition time. */
    readonly receivedTimeMs: number;
    /** Native four-bit counters, including wraparound. Multiples of 16 lost frames cannot be detected. */
    readonly sequences: Uint8Array;
    /** Four native digital bit rows; electrical directions/meaning depend on the actual hardware. */
    readonly digital: readonly [Uint8Array, Uint8Array, Uint8Array, Uint8Array];
    /** Unscaled ADC counts in selected-channel order. First four packed positions are 10-bit, later positions 6-bit. */
    readonly analog: readonly {
        readonly channel: BitalinoChannel;
        readonly resolutionBits: 10 | 6;
        readonly counts: Uint16Array;
    }[];
    /** Owned complete frames, including digital, counter, padding and CRC bits. */
    readonly raw: Uint8Array;
    /** Loss evidence only. minimumMissingSamples is batch-local; exactDroppedSamples is always unknown. */
    readonly counter: {
        readonly bits: 4;
        readonly discontinuities: number;
        readonly totalDiscontinuities: number;
        readonly minimumMissingSamples: number;
        readonly exactDroppedSamples: null;
    };
}
export interface BitalinoOptions<Model extends BitalinoModel = BitalinoModel> {
    readonly model: Model;
    readonly source: SourceIdentity;
    readonly channels: readonly BitalinoChannel[];
    readonly sampleRateHz: 1 | 10 | 100 | 1000;
    /** Host/worker creates an already configured, idle device port. No hidden Bluetooth discovery or first-device guessing. */
    readonly openPort: (signal: AbortSignal) => BitalinoPort | Promise<BitalinoPort>;
    readonly signal?: AbortSignal;
    /** 1..4096 samples; default min(32, sampleRateHz). Whole-batch acquisition must fit timeoutMs. */
    readonly batchSamples?: number;
    /** Whole-operation deadline, including fragmented replies/pacing. Default 15000ms, range 1..300000. */
    readonly timeoutMs?: number;
    /** Command pacing required by the documented API. Default100ms, minimum100ms; no per-sample timers. */
    readonly commandIntervalMs?: number;
    /** Default fail: stop acquisition on visible sequence gaps. report retains raw counters but DSP refuses the discontinuous session. */
    readonly discontinuity?: 'fail' | 'report';
}
export interface BitalinoCloseReport {
    /** True if stop/transport cleanup failed or exceeded its bound; uncertain resources remain quarantined. */
    readonly forced: boolean;
    /** Local write accepted a stop byte; not a firmware acknowledgement or verified device state. */
    readonly stopCommandSent: boolean;
}
interface BitalinoBaseConnection {
    readonly closed: boolean;
    readonly state: 'idle' | 'acquiring' | 'closed';
    readonly port: BitalinoPort;
    /** First read starts acquisition. There is no background drain or fabricated UTC clock. */
    read(): Promise<BitalinoBatch>;
    /** Initial idle state only. Native line and exact bytes; no unbounded version retry. */
    version(): Promise<{
        readonly text: string;
        readonly raw: Uint8Array;
    }>;
    /** Initial idle only: native threshold register 0..63. sent is a local write, not device acknowledgement. */
    setBatteryThreshold(value: number): Promise<{
        sent: true;
    }>;
    /** Best-effort stop then transport release; idempotent. Retains an explicit forced-cleanup report. */
    close(): Promise<BitalinoCloseReport>;
}
/** Model-specific native methods remain visible only on the relevant concrete model. */
export type BitalinoConnection<Model extends BitalinoModel = BitalinoModel> = BitalinoBaseConnection & (Model extends 'bitalino-1' ? {
    /** Original generation: four native 0/1 outputs, acquiring mode only; no automatic actuation. */
    setDigitalOutputs(values: readonly [0 | 1, 0 | 1, 0 | 1, 0 | 1]): Promise<{
        sent: true;
    }>;
} : {
    /** Initial idle only. Returns six ADC words, battery ADC, threshold, digital bits and owned raw bytes. */
    getState(): Promise<ReturnType<typeof decodeBitalinoState>>;
    /** Modern generation PWM: integer 0..255. Explicit two-part output command with pacing, no firmware ACK. */
    setPwm(value: number): Promise<{
        sent: true;
    }>;
    /** Modern generation: two native 0/1 outputs; sent means local transport acceptance only. */
    setDigitalOutputs(values: readonly [0 | 1, 0 | 1]): Promise<{
        sent: true;
    }>;
});
/** Independent command/stream coordinator. No vendor runtime, raw-data resynchronization guessing or firmware-mode auto-detection. */
export declare function connectBitalino<Model extends BitalinoModel>(input: BitalinoOptions<Model>): Promise<BitalinoConnection<Model>>;
export interface BitalinoCalibration {
    readonly scale: number;
    readonly offset?: number;
    readonly unit: string;
}
/** Explicit calibration on new arrays. No sensor gain/supply/placement is guessed, and discontinuous sessions cannot be made dense silently. */
export declare function bitalinoBatchToSignalBlock(batch: BitalinoBatch, options?: {
    channels?: readonly BitalinoChannel[];
    calibration?: Partial<Record<BitalinoChannel, BitalinoCalibration>>;
}): SignalBlock;
export {};
