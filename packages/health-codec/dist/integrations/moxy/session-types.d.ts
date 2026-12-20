import type { SourceIdentity } from "../../core/index.js";
import type { ByteSessionOptions, ByteSessionCloseReport } from "../../local/byte-session.js";
import type { MoxyDecoderOptions, MoxyConverterFrame, MoxyDecoderStats, MoxyMuscleOxygen } from "./types.js";
/** Selected, already configured and transmitting converter. No console/radio writes.
 * Owns the returned port; host must not read it independently until closed. */
export interface MoxyOptions extends ByteSessionOptions, MoxyDecoderOptions {
    /** Host-approved user/connection/device/transport, copied before opening. Each
     * identity string is nonempty, at most256 code units and contains no NUL. */
    readonly source: SourceIdentity;
    /** Opens one explicitly selected port, owned by this session. Honor signal;
     * a late port arriving after abort/deadline is closed without being read. */
    readonly openPort: ByteSessionOptions["openPort"];
    /** Cancels open/read and initiates owned close; never disables the sensor radio. */
    readonly signal?: AbortSignal;
    /** Whole opening/read deadline across all fragments; default15000ms,1..300000. */
    readonly timeoutMs?: number;
    /** Maximum cleanup wait; default2000ms,1..30000. Forced/unacknowledged close
     * leaves that port quarantined instead of pretending native I/O has stopped. */
    readonly closeTimeoutMs?: number;
}
export interface MoxyReading {
    readonly source: SourceIdentity;
    readonly packet: MoxyConverterFrame;
    /** Receipt of the chunk completing this frame, in the host's declared ms clock.
     * Not UTC, sensor measurement time or a synchronized acquisition timestamp. */
    readonly receivedTimeMs: number;
    /** Local accepted-frame index only. No native loss counter exists. */
    readonly receivedPacketIndex: number;
    readonly diagnostics: MoxyDecoderStats;
    readonly clock: "host-receipt-no-device-clock";
    readonly lossDetection: "framing-only-no-checksum-or-native-counter";
}
export interface MoxyConnection {
    readonly closed: boolean;
    /** Demand-driven, one exclusive reader, exactly one frame per call. Unknown and
     * unrelated pages are returned unchanged; the unconsumed chunk suffix is kept. */
    read(): Promise<MoxyReading>;
    stats(): MoxyDecoderStats;
    /** Bounded, idempotent owned close. Reports unconsumed bytes and cleanup result.
     * Closing the host link does not stop radio transmission or native acquisition. */
    close(): Promise<ByteSessionCloseReport>;
}
/** Common route pins one converter channel to host-declared muscle-oxygen profile1.
 * This declaration must match hardware configuration; setup cannot retarget it. */
export type MoxyDeviceOptions = Omit<MoxyOptions, "channels" | "signal">;
/** Empty setup only. Identity, channel, profile and opener are pinned by the host. */
export type MoxySetup = Readonly<Record<string, never>>;
/** Both selected quantities from the same packet; raw keeps all pages/bits/source.
 * SmO2 is muscle saturation, not arterial SpO2 or raw detector PPG. */
export interface MoxyNirsData extends MoxyMuscleOxygen {
    readonly channel: number;
    readonly clock: "host-receipt-no-device-clock";
}
