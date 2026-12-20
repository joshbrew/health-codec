/** Explicit unencrypted BP2 realtime layout audited against Lepu SDK1.3.9.
 * Does not select BP2W/LeBP2W,older opposite pulse-bit semantics or encrypted firmware.
 */
export interface ViatomBp2DecodeOptions {
    readonly profile: "bp2-sdk139-rt";
    /** Default preserves source counts. Explicit SDK decimal scale never zeroes source markers. */
    readonly calibration?: "native-counts" | "sdk-0.003098";
    /** Default4096;hard32751 samples,checked before copying/allocating waveform arrays. */
    readonly maxWaveSamples?: number;
}
export interface ViatomBp2Status {
    /** Original u8;unknown codes are preserved. SDK signed-byte interpretation is also exposed. */
    readonly deviceStatusRaw: number;
    readonly sdkDeviceStatus: number;
    readonly state: "sleep" | "history" | "charging" | "ready" | "bp-measuring" | "bp-end" | "ecg-measuring" | "ecg-end" | "bp-average-measuring" | "bp-average-wait" | "bp-average-end" | "ven" | null;
    readonly battery: {
        readonly statusRaw: number;
        readonly state: "normal" | "charging" | "charged" | "low" | null;
        /** Unclamped native u8,including values outside0..100. */
        readonly percentRaw: number;
        readonly millivoltsRaw: number;
        readonly volts: number;
        readonly raw: Uint8Array;
    };
    readonly averageCount: number;
    /** Native u8;no time unit inferred. */
    readonly averageWaitTick: number;
    /** Byte7 is a boolean==1 in SDK1.3.9;its semantic meaning is not established. */
    readonly flagRaw: number;
    readonly sdkFlag: boolean;
    readonly reserved: number;
    readonly raw: Uint8Array;
}
interface ParameterBase {
    /** Exact twenty parameter bytes,including reserved bytes. */
    readonly raw: Uint8Array;
}
export type ViatomBp2Parameter = (ParameterBase & {
    readonly kind: "bp-measuring";
    readonly type: 0;
    /** LE u16,not signed16 despite SDK helper being named toInt. */
    readonly pressureRaw: number;
    readonly sdkPressure: number;
    readonly pressureUnit: "native";
    readonly pulseCode: number;
    readonly pulse: boolean;
    readonly pulseRate: number;
    readonly deflateCode: number;
    readonly deflate: boolean;
    readonly byte0: number;
}) | (ParameterBase & {
    readonly kind: "bp-result";
    readonly type: 1;
    readonly deflateCode: number;
    readonly deflate: boolean;
    readonly pressureRaw: number;
    /** SDK result pressure is not divided by100 as measuring pressure is. */
    readonly sdkPressure: number;
    readonly pressureUnit: "native";
    readonly systolicRaw: number;
    readonly diastolicRaw: number;
    readonly meanRaw: number;
    readonly pulseRate: number;
    readonly resultCodeRaw: number;
    readonly sdkResultCode: number;
}) | (ParameterBase & {
    readonly kind: "ecg-measuring";
    readonly type: 2;
    /** Full unsigned32. No seconds/ms or UTC assertion;SDK Int bit pattern is separate. */
    readonly durationRaw: number;
    readonly sdkDuration: number;
    readonly flagsRaw: number;
    readonly unknownFlags: number;
    readonly poorSignal: boolean;
    readonly leadOff: boolean;
    readonly heartRate: number;
}) | (ParameterBase & {
    readonly kind: "ecg-result";
    readonly type: 3;
    /** Device's original32-bit result;no clinical reinterpretation. */
    readonly resultRaw: number;
    readonly sdkResultCode: number;
    readonly heartRate: number;
    readonly qrsRaw: number;
    readonly pvcsRaw: number;
    readonly qtcRaw: number;
}) | (ParameterBase & {
    readonly kind: "opaque";
    readonly type: number;
});
export interface ViatomBp2Wave {
    /** Original signed LE16 words.32767 remains32767,unlike the SDK display array. */
    readonly values: Int16Array;
    /** 1 for source word32767;SDK replaces that word with zero for display. Not a loss count. */
    readonly sdkZeroMarker: Uint8Array;
    readonly unit: "native-count";
    /**250 only for ECG types2/3;no cadence inferred for BP/unknown payload types. */
    readonly documentedSampleRateHz: 250 | null;
    readonly calibration: NonNullable<ViatomBp2DecodeOptions["calibration"]>;
    /** Unfiltered original counts times0.003098 when explicitly selected for ECG;markers remain visible.
     * Float64 arithmetic uses the documented decimal,not JVM Float32 rounding.
     */
    readonly millivolts: Float64Array | null;
    /** Native u16 waveformSize. Manufacturer parser does not enforce a unit or compare it to payload length. */
    readonly declaredSizeRaw: number;
    readonly sampleCount: number;
    readonly raw: Uint8Array;
}
export interface ViatomBp2Live {
    readonly profile: "bp2-sdk139-rt";
    readonly status: ViatomBp2Status;
    readonly parameter: ViatomBp2Parameter;
    readonly wave: ViatomBp2Wave;
    /** Complete detached payload. Envelope/CRC/sequence must be validated separately. */
    readonly raw: Uint8Array;
    /** Payload contains no audited absolute acquisition timestamp or continuity counter. */
    readonly clockBasis: "not-provided";
}
export {};
