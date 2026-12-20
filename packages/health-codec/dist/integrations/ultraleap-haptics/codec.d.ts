/** Pure packed SDK data tools. These bytes are copied native structure payloads,
 * not raw USB/HID packets or a portable network protocol. */
export declare const ULTRALEAP_HAPTICS_PROFILE: 'ultraleap-haptics-4.1.1-windows-x64-hdk-rec192';
export type UltraleapHapticsProfile = typeof ULTRALEAP_HAPTICS_PROFILE;
export declare class UltraleapHapticsError extends Error {
    readonly code: 'format' | 'capacity';
    constructor(code: 'format' | 'capacity');
}
export interface UltraleapHapticsControlPoint {
    /** Original float32 position components,metres. No hand/anatomical axis mapping. */ readonly x: number;
    readonly y: number;
    readonly z: number;
    /** Reported direction components;never silently normalized. */ readonly dx: number;
    readonly dy: number;
    readonly dz: number;
    /** Rendered normalized intensity field,not measured pressure. Out-of-range/nonfinite bits are preserved,not clamped. */ readonly intensity: number;
}
export interface UltraleapHapticsTimedControlPoint {
    readonly profile: UltraleapHapticsProfile;
    readonly cp: UltraleapHapticsControlPoint;
    /** Original unaligned native double. No epoch,unit or clock conversion asserted. */ readonly time: number;
    /** Exact owned36-byte little-endian packed record,including NaN payloads/-0. */ readonly raw: Uint8Array;
}
/** Decode one exact packed ulh_control_point_at_time snapshot. No SDK import,
 * hardware access,emission or semantic assertion that these are sensor samples. */
export declare function decodeUltraleapHapticsControlPoint(input: Uint8Array): UltraleapHapticsTimedControlPoint;
/** Decode an exact written-count prefix already copied by a native owner.
 * 0..4096 records,oldest-first as returned. One owned batch copy;raw record views
 * share that owned buffer. No implicit capacity tail,sort,dedup,time conversion,
 * native history consumption or additional allocation from an SDK-reported size. */
export declare function decodeUltraleapHapticsHistory(input: Uint8Array, writtenCount: number): readonly UltraleapHapticsTimedControlPoint[];
export interface UltraleapHapticsFirmwareContent {
    readonly git_hash: number;
    readonly major: number;
    readonly minor: number;
    readonly patch: number;
    readonly dirty: boolean;
    readonly valid: boolean;
    /** Exact12-byte ABI record,including three padding bytes. valid:false does not erase reported fields. */ readonly raw: Uint8Array;
}
export interface UltraleapHapticsFirmwareVersions {
    readonly profile: UltraleapHapticsProfile;
    readonly fpga_solver_version: UltraleapHapticsFirmwareContent;
    readonly mcu_bootloader_version: UltraleapHapticsFirmwareContent;
    readonly mcu_dfu_flashloader_version: UltraleapHapticsFirmwareContent;
    readonly mcu_fpga_programmer_version: UltraleapHapticsFirmwareContent;
    readonly mcu_haptics_app_version: UltraleapHapticsFirmwareContent;
    readonly hardware_version: UltraleapHapticsFirmwareContent;
    /** Owned complete72-byte ABI snapshot. Component raw views share this buffer. */ readonly raw: Uint8Array;
}
/** Decode all six firmware records using the compiled Windows-x64 layout.
 * Strict canonical bool bytes,original uint32 hashes/version fields and padding.
 * This does not query a device,flash firmware or certify calibration/compatibility. */
export declare function decodeUltraleapHapticsFirmwareVersions(input: Uint8Array): UltraleapHapticsFirmwareVersions;
