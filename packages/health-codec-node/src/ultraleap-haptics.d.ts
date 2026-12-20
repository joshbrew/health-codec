import type {UltraleapHapticsProfile,UltraleapHapticsTimedControlPoint,UltraleapHapticsFirmwareVersions} from 'health-codec/local/ultraleap-haptics';
export interface UltraleapHapticsDeviceSelection{
 readonly kind:'device';
 /** Exact point-in-time candidate index0..127. No auto-open-all or first-device fallback;
  * native identity is only available after opening this candidate. */readonly candidateIndex:number;
 /** Exact nonempty non-NUL native bytes,not assumed UTF8. All three must match before reads. */readonly identifier:Uint8Array;readonly modelName:Uint8Array;readonly serialNumber:Uint8Array;
}
export interface UltraleapHapticsMockSelection{
 /** Explicit SDK mock creation;never an automatic fallback for absent hardware. */readonly kind:'sdk-mock';readonly modelName:Uint8Array;readonly serialNumber:Uint8Array;
}
export interface UltraleapHapticsOptions{
 /** Explicit absolute stdlib Python3 interpreter;no pip/install/search. */readonly pythonExecutable:string;
 /** Explicit trusted SDK4.1.1 Windows-x64 DLL;adjacent dependencies remain external.
  * Loaded only inside the isolated native owner on create,never on import. */readonly libraryPath:string;
 readonly profile:UltraleapHapticsProfile;
 readonly selection:UltraleapHapticsDeviceSelection|UltraleapHapticsMockSelection;
 /** Verifies SDK-reported nonemission before each operation and after history/recent reads.
  * No start,stop,reset,JSON,tracker,primitive or emission symbol is bound. */readonly mode:'nonemitting-monitor';
 /** Required explicit read semantics. peek may repeat data;consume removes returned history. */readonly historyMode:'peek'|'consume';
 /** Default256,1..4096 copied records per request. Native maximum never controls allocation. */readonly historyCapacity?:number;
 /** Default256,32..4096. Maximum borrowed C-string scan incl NUL. */readonly stringLimitBytes?:number;
 /** Default10000ms,100..300000. A stalled native call retires the owner. */readonly timeoutMs?:number;
 /** Default2000ms,100..30000 grace before kill;actual process exit is still awaited. */readonly closeTimeoutMs?:number;
 /** Default60000ms,1000..300000. No idle polling/heartbeat. */readonly leaseMs?:number;
 readonly signal?:AbortSignal;
}
export interface UltraleapHapticsVersionInfo{
 /** Original borrowed strings copied while valid. No Unicode or version-string reconstruction. */
 readonly version_string:Uint8Array;readonly long_version_string:Uint8Array;readonly build_date:Uint8Array;readonly platform_name:Uint8Array;readonly variant_name:Uint8Array;
 readonly major_version:4;readonly minor_version:1;readonly patch_version:1;
}
export interface UltraleapHapticsIdentity{
 readonly identifier:Uint8Array;readonly modelName:Uint8Array;readonly serialNumber:Uint8Array;
 readonly isMock:boolean;readonly connected:boolean;readonly connectionType:number;
}
export interface UltraleapHapticsFirmwareReceipt{
 readonly nativeStatus:0;readonly firmware:UltraleapHapticsFirmwareVersions;
 /** Same owned72-byte buffer as firmware.raw,including native padding. */readonly raw:Uint8Array;
}
export interface UltraleapHapticsMetadata{
 readonly profile:UltraleapHapticsProfile;readonly mode:'nonemitting-monitor';readonly selection:UltraleapHapticsOptions['selection'];
 readonly identity:UltraleapHapticsIdentity;readonly selectionVerified:true;
 /** Native strings/mock flags are SDK observations,not independent physical acceptance. */readonly physicalIdentityVerified:false;
 readonly libraryVersion:UltraleapHapticsVersionInfo;readonly firmware:UltraleapHapticsFirmwareReceipt;
 readonly controlPointUpdateFrequency:number;
 /** Source size_t preserved even beyond JS safe integers. Never used for automatic allocation. */readonly historyMaximum:bigint;
 readonly historyCapacity:number;readonly historyMode:'peek'|'consume';readonly hapeVersion:3;readonly hapeSupported:true;
 readonly emitting:false;readonly emissionEnabledByOwner:false;
 readonly nativeWidths:Readonly<{pointer:8;sizeT:8;status:4;bool:1;versionInfo:56}>;
}
export type UltraleapHapticsHistoryMethod='ulh_device_get_control_point_history'|'ulh_device_consume_control_point_history';
export interface UltraleapHapticsHistory{
 readonly nativeStatus:0;
 /** Local successful history-call counter,including direct .api history calls. Not a device clock. */readonly sequence:number;
 readonly method:UltraleapHapticsHistoryMethod;readonly requestedCount:number;readonly writtenCount:number;
 /** Oldest-first render/mock telemetry. Empty history remains explicit success,not stale samples. */readonly points:readonly UltraleapHapticsTimedControlPoint[];
 /** Exact written prefix. Raw point views share this one owned batch buffer. */readonly raw:Uint8Array;
}
export interface UltraleapHapticsFailure{
 readonly code:string;readonly nativeStatus?:number;readonly operation?:string;readonly emitting?:boolean;readonly identity?:UltraleapHapticsIdentity;
 readonly historyFailure?:Readonly<{method:UltraleapHapticsHistoryMethod;nativeStatus:number;requestedCount:number;returnedCount:bigint;rawBuffer:Uint8Array}>;
 readonly recentFailure?:Readonly<{nativeStatus:number;rawBuffer:Uint8Array}>;
 readonly firmwareFailure?:Readonly<{nativeStatus:number;rawBuffer:Uint8Array}>;
}
export interface UltraleapHapticsCloseReport{
 readonly forced:boolean;readonly processExited:true;readonly noHandleOpened:boolean;readonly unknownOwnership:boolean;readonly selectionVerified:boolean;
 readonly nonemittingRequired:boolean;
 /** SDK is_emitting returned false during cleanup. Not an acoustic-pressure measurement. */readonly nonemittingObserved:boolean;readonly emittingAtClose:boolean|null;readonly emissionQueryStatus?:number;
 readonly emissionEnabledByOwner:false;readonly physicalStopAcknowledged:false;
 readonly handleClosed:boolean;readonly closeStatus?:number;
 /** No context exit after a failed close or ambiguous native reference ownership. */readonly contextExitRequired:boolean;readonly contextClosed:boolean;readonly contextExitStatus?:number;
 readonly listFreeRequired:boolean;readonly listFreed:boolean;
 readonly errors:readonly Readonly<{operation:string;code:string;nativeStatus?:number}>[];
 /** Original startup/read/native-state failure separate from cleanup errors. */readonly failure?:UltraleapHapticsFailure;
}
export class UltraleapHapticsHostError extends Error{
 constructor(code:UltraleapHapticsHostError['code'],nativeStatus?:number);
 readonly code:'input'|'aborted'|'ownership'|'backend-missing'|'backend-version'|'backend'|'device'|'metadata'|'format'|'capacity'|'sequence'|'deadline'|'busy'|'closed'|'not-ready'|'unsupported';readonly nativeStatus?:number;
}
export interface UltraleapHapticsApi{
 /** Actual SDK pointer-returning version query copied into an owned record;no invented status code. */ulh_get_version_info():Promise<{readonly version:UltraleapHapticsVersionInfo}>;
 /** Owned snapshot assembled while the borrowed info/identity pointers remain valid.
  * No native pointer/reference escapes the owner. Changed identity retires the session. */ulh_device_get_info():Promise<{readonly identity:UltraleapHapticsIdentity}>;
 ulh_device_get_identifier():Promise<{readonly raw:Uint8Array}>;
 ulh_device_get_model_name():Promise<{readonly raw:Uint8Array}>;
 ulh_device_get_serial_number():Promise<{readonly raw:Uint8Array}>;
 ulh_device_info_get_connection_type():Promise<{readonly value:number}>;
 ulh_device_info_is_mock():Promise<{readonly nativeStatus:0;readonly value:boolean}>;
 ulh_device_is_mock():Promise<{readonly nativeStatus:0;readonly value:boolean}>;
 ulh_device_is_connected():Promise<{readonly value:true}>;
 ulh_device_get_firmware_versions():Promise<UltraleapHapticsFirmwareReceipt>;
 /** Original uint32 frequency,including zero;no derived sample clock. */ulh_device_get_control_point_update_frequency():Promise<{readonly nativeStatus:0;readonly frequency:number}>;
 /** Exact native recent-point output. Zero/unchanged data is not silently labeled fresh. */ulh_device_get_recent_control_point():Promise<{readonly nativeStatus:0;readonly point:UltraleapHapticsTimedControlPoint;readonly raw:Uint8Array}>;
 /** Optional count1..configured capacity. Does not consume or deduplicate history. */ulh_device_get_control_point_history(count?:number):Promise<UltraleapHapticsHistory>;
 /** Explicit destructive history read; shares the same single request credit. */ulh_device_consume_control_point_history(count?:number):Promise<UltraleapHapticsHistory>;
 ulh_device_get_control_point_history_max_size():Promise<{readonly nativeStatus:0;readonly maxSize:bigint}>;
 /** Explicit native history mutation,0..4096. Shrinking may lose newest points per SDK docs;
  * local read capacity remains separately pinned. No implicit resize at setup. */ulh_device_set_control_point_history_max_size(maxSize:number):Promise<{readonly nativeStatus:0;readonly maxSize:bigint}>;
 /** Explicit destructive history clear;never called automatically. */ulh_device_clear_control_point_history():Promise<{readonly nativeStatus:0}>;
 ulh_device_hape_get_version():Promise<{readonly nativeStatus:0;readonly version:3}>;
 ulh_device_hape_is_supported():Promise<{readonly nativeStatus:0;readonly value:true}>;
 /** Active/unexpected emission fails this selected monitor and is retained in cleanup diagnostics.
  * This API never sends stop/start commands to hide that state. */ulh_device_hape_is_emitting():Promise<{readonly nativeStatus:0;readonly value:false}>;
}
export interface UltraleapHapticsConnection{
 /** Startup queries only;no history priming,clearing,resizing or emission command. */readonly ready:Promise<UltraleapHapticsMetadata>;
 /** Actual native child exit or OS-confirmed failure to create it. Process death is not SDK cleanup. */readonly closedPromise:Promise<UltraleapHapticsCloseReport>;readonly closed:boolean;
 metadata():UltraleapHapticsMetadata;
 /** Pinned peek/consume semantics with optional count1..configured capacity. */read(count?:number):Promise<UltraleapHapticsHistory>;
 readonly api:UltraleapHapticsApi;
 close():Promise<UltraleapHapticsCloseReport>;
 stats():Readonly<{pending:boolean;stderrBytes:number;processExited:boolean;receiveBufferBytes:number;leaseHeld:boolean;lastFailure:UltraleapHapticsHostError['code']|null}>;
}
/** Explicit optional Windows-x64 SDK4 owner. Import is inert;this call starts one
 * isolated stdlib process. SDK2/STRATOS,firmware and managed emission are not this route. */
export function createUltraleapHaptics(options:UltraleapHapticsOptions):UltraleapHapticsConnection;
