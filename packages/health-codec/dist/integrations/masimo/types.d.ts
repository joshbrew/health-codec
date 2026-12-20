import type { SourceIdentity } from '../../core/index.js';
import type { ByteSessionOptions, ByteSessionCloseReport, ReadOnlyBytePort } from '../../local/byte-session.js';
/** Selected manufacturer service-manual ASCII1 record; not IAP, ASCII2L, MightySat BLE or SafetyNet. */
export type MasimoProfile = 'radical7-service-4649a';
export declare class MasimoError extends Error {
    readonly code: 'input' | 'format' | 'busy' | 'closed' | 'aborted' | 'deadline' | 'capacity' | 'transport' | 'ownership';
    constructor(code: 'input' | 'format' | 'busy' | 'closed' | 'aborted' | 'deadline' | 'capacity' | 'transport' | 'ownership');
}
export interface MasimoAscii1Options {
    readonly profile: MasimoProfile;
    /** Explicit host-confirmed record delimiter. The service manual prints a record, not its terminator bytes. */
    readonly lineEnding: 'crlf' | 'lf';
    /** Maximum record body bytes; default512, range128..4096. Overflow fails closed. */
    readonly maxLineBytes?: number;
}
export interface MasimoValue<U extends '%' | 'beats/min'> {
    /** Dash placeholders become null; zero remains zero. No missing-value interpolation. */
    readonly value: number | null;
    readonly unit: U;
    /** Exact native token, including percent sign, precision and dash placeholders. */
    readonly raw: string;
    /** Status masks are preserved separately; numeric availability does not establish clinical validity. */
    readonly validity: 'not-interpreted';
}
export interface MasimoCalendar {
    readonly date: string;
    readonly time: string;
    readonly month: number;
    readonly day: number;
    readonly yearOfCentury: number;
    readonly hour: number;
    readonly minute: number;
    readonly second: number;
    /** Native two-digit year and local clock. Century, timezone, DST and synchronization are unknown. */
    readonly clock: 'device-local-unresolved-century';
}
export interface MasimoAscii1Packet {
    readonly profile: MasimoProfile;
    /** Owned exact ASCII body, excluding caller-selected terminator. */
    readonly raw: Uint8Array;
    readonly text: string;
    readonly calendar: MasimoCalendar;
    /** Leading zeros retained. This is source metadata, not authenticated patient/device identity. */
    readonly serialNumber: string;
    readonly oxygenSaturation: MasimoValue<'%'>;
    readonly pulseRate: MasimoValue<'beats/min'>;
    readonly perfusionIndex: MasimoValue<'%'>;
    readonly carboxyhemoglobin: MasimoValue<'%'>;
    readonly methemoglobin: MasimoValue<'%'>;
    /** Exact native tokens. This selected service contract does not define their scaling or bit meanings. */
    readonly native: {
        readonly desat: string;
        readonly piDelta: string;
        readonly pvi: string;
        readonly alarm: string;
        readonly exception: string;
    };
    /** All key/value tokens, including additional unknown native fields. Duplicates are rejected. */
    readonly fields: Readonly<Record<string, string>>;
    /** ASCII framing only; no packet checksum, sequence counter or quality inference. */
    readonly integrity: 'ascii-record-only';
}
export interface MasimoDiagnostics {
    readonly receivedBytes: number;
    readonly acceptedPackets: number;
    readonly pendingBytes: number;
    readonly failed: boolean;
}
export type MasimoPort = ReadOnlyBytePort;
export type MasimoCloseReport = ByteSessionCloseReport;
export interface MasimoOptions extends MasimoAscii1Options, ByteSessionOptions {
    /** Optional host-pinned comparison against native SN. Mismatch terminates acquisition. Not hardware attestation. */
    readonly expectedSerialNumber?: string;
}
export interface MasimoBatch {
    readonly source: SourceIdentity;
    readonly packet: MasimoAscii1Packet;
    /** Host receipt of the chunk completing this record; distinct from the unresolved device calendar. */
    readonly receivedTimeMs: number;
    readonly receivedPacketIndex: number;
    readonly diagnostics: MasimoDiagnostics;
}
export interface MasimoConnection {
    readonly closed: boolean;
    /** Next complete record; exclusive reader, no background prefetch. */
    read(): Promise<MasimoBatch>;
    stats(): MasimoDiagnostics;
    /** Closes only the owned link. No hardware stop/configuration command is sent. */
    close(): Promise<MasimoCloseReport>;
}
