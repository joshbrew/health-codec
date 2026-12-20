import type { SourceIdentity } from "health-codec";
export {
  openDsiSdk,
  dsiSdkSourceSelections,
  type DsiSdkManagementOptions,
  type DsiSdkManagementSession,
  type DsiSdkManagementClose,
  type DsiSdkNativeReceipt,
  type DsiSdkMetadataReceipt,
  type DsiSdkMontageWrite,
  type DsiSdkExpressionWrite,
  type DsiSdkBufferDurations,
  type DsiSdkBufferController,
  type DsiSdkImpedance,
  type DsiSdkBattery,
  type DsiSdkMessageBatch,
  type DsiSdkBufferedChannel,
  type DsiSdkSignalsSnapshot,
  type DsiSdkProcessingStages,
} from "./integrations/dsi/sdk/management.js";
import {
  dsiSdkSourceDevice,
  type DsiSdkSelection,
  type DsiSdkMetadata,
  type DsiSdkChunk,
  type DsiSdkConnection,
} from "health-codec/local/dsi/sdk";
/** Export names from the reviewed public1.13.1 header. Presence is not callable ABI acceptance. */
export type DsiSdkExport =
  | "DSI_Error"
  | "DSI_ClearError"
  | "DSI_SetErrorCallback"
  | "DSI_SanityCheck"
  | "DSI_Console"
  | "DSI_Sleep"
  | "DSI_PythonString"
  | "DSI_GetAPIVersion"
  | "DSI_GetDefaultPort"
  | "DSI_Headset_New"
  | "DSI_Headset_Delete"
  | "DSI_Headset_SetVerbosity"
  | "DSI_Headset_SetMessageCallback"
  | "DSI_Headset_SetSampleCallback"
  | "DSI_Headset_Connect"
  | "DSI_Headset_IsConnected"
  | "DSI_Headset_SecondsSinceConnection"
  | "DSI_Headset_GetPort"
  | "DSI_Headset_Disconnect"
  | "DSI_Headset_ChooseChannels"
  | "DSI_Headset_AddChannelToMontage_FromSource"
  | "DSI_Headset_AddChannelToMontage_FromString"
  | "DSI_Headset_SetTraditionalReference"
  | "DSI_Headset_SetDefaultReference"
  | "DSI_Headset_GetFactoryReferenceString"
  | "DSI_Headset_GetReferenceString"
  | "DSI_Headset_ForgetMontage"
  | "DSI_Headset_UseNamingScheme"
  | "DSI_Headset_RenameSource"
  | "DSI_Headset_AddSourceAliases"
  | "DSI_Headset_GetNumberOfChannels"
  | "DSI_Headset_GetNumberOfSources"
  | "DSI_Headset_GetChannelByIndex"
  | "DSI_Headset_GetChannelByName"
  | "DSI_Headset_GetSourceByIndex"
  | "DSI_Headset_GetSourceByName"
  | "DSI_Headset_IsBlueToothInitialized"
  | "DSI_Headset_ReallocateBuffers"
  | "DSI_Headset_FlushBuffers"
  | "DSI_Headset_GetNumberOfBufferedSamples"
  | "DSI_Headset_GetNumberOfOverflowedSamples"
  | "DSI_Headset_ConfigureBufferingController"
  | "DSI_Headset_ConfigureBatch"
  | "DSI_Headset_StartBackgroundAcquisition"
  | "DSI_Headset_StopBackgroundAcquisition"
  | "DSI_Headset_WaitForBatch"
  | "DSI_Headset_Idle"
  | "DSI_Headset_Receive"
  | "DSI_Headset_KillDataStream"
  | "DSI_Headset_GetAlarm"
  | "DSI_Headset_GetNumberOfAlarms"
  | "DSI_Headset_ClearAlarms"
  | "DSI_Headset_SendBatteryQuery"
  | "DSI_Headset_GetBatteryLevel"
  | "DSI_Headset_GetBatteryLevelString"
  | "DSI_Headset_GetFirmwareRevision"
  | "DSI_Headset_GetMontageString"
  | "DSI_Headset_GetSourceNames"
  | "DSI_Headset_GetInfoString"
  | "DSI_Headset_GetSensorCount"
  | "DSI_Headset_GetSerialNumber"
  | "DSI_Headset_GetSamplingRate"
  | "DSI_Headset_GetFilterMode"
  | "DSI_Headset_GetDataAcquisitionMode"
  | "DSI_Headset_GetImpedanceDriverMode"
  | "DSI_Headset_GetAnalogResetMode"
  | "DSI_Headset_GetImpedanceCMF"
  | "DSI_Headset_StartDataAcquisition"
  | "DSI_Headset_StopDataAcquisition"
  | "DSI_Headset_StartImpedanceDriver"
  | "DSI_Headset_StopImpedanceDriver"
  | "DSI_Headset_StartAnalogReset"
  | "DSI_Headset_LockAnalogReset"
  | "DSI_Headset_ReleaseAnalogReset"
  | "DSI_Headset_Shutdown"
  | "DSI_Headset_AddProcessingStage"
  | "DSI_Headset_ReallocateStageBuffers"
  | "DSI_Headset_GetNumberOfProcessingStages"
  | "DSI_Headset_GetProcessingStageByIndex"
  | "DSI_Headset_GetProcessingStageByName"
  | "DSI_ProcessingStage_GetChannelByIndex"
  | "DSI_ProcessingStage_GetChannelByName"
  | "DSI_ProcessingStage_ClearChannels"
  | "DSI_ProcessingStage_AddChannel"
  | "DSI_ProcessingStage_GetInput"
  | "DSI_ProcessingStage_GetName"
  | "DSI_ProcessingStage_ParamData"
  | "DSI_ProcessingStage_GetNumberOfChannels"
  | "DSI_ProcessingStage_Read"
  | "DSI_ProcessingStage_Write"
  | "DSI_Channel_LookBack"
  | "DSI_Channel_ReadBuffered"
  | "DSI_Channel_GetNumberOfBufferedSamples"
  | "DSI_Channel_GetNumberOfOverflowedSamples"
  | "DSI_Channel_GetBufferCapacity"
  | "DSI_Channel_FlushOutputBuffer"
  | "DSI_Channel_SetName"
  | "DSI_Channel_GetName"
  | "DSI_Channel_GetString"
  | "DSI_Channel_GetSignal"
  | "DSI_Channel_CalculateRawSignal"
  | "DSI_Channel_IsReferentialEEG"
  | "DSI_Channel_IsTrigger"
  | "DSI_Source_IsTrigger"
  | "DSI_Source_IsSensor"
  | "DSI_Source_IsReferentialEEG"
  | "DSI_Source_IsFactoryReference"
  | "DSI_Source_IsCommonModeSignal"
  | "DSI_Source_SetName"
  | "DSI_Source_GetName"
  | "DSI_Source_GetSignal"
  | "DSI_Source_GetGain"
  | "DSI_Source_GetImpedanceEEG"
  | "DSI_Source_GetImpedanceCMF"
  | "DSI_Source_GetDCOffset";
export class DsiSdkNativeError extends Error {
  readonly code:
    | "input"
    | "ownership"
    | "backend-missing"
    | "backend-version"
    | "backend"
    | "format"
    | "capacity"
    | "device"
    | "deadline"
    | "aborted"
    | "closed"
    | "busy"
    | "metadata"
    | "sequence";
  constructor(code: DsiSdkNativeError["code"]);
  /** Present after an owned helper was started; no ACK means deviceOpened can be absent. */
  readonly close?: {
    readonly forced: boolean;
    readonly processExited: boolean;
    readonly deviceOpened?: false;
  };
}
export interface DsiSdkRuntimeOptions {
  /** Existing absolute Python3.11+;stdlib only,no vendor Python package. */ readonly pythonExecutable: string;
  /** Existing absolute trusted DLL/so;SHA256 is checked before loading. No default search/install. */ readonly libraryPath: string;
  readonly librarySha256: string;
  /** Exact expected printable ASCII DSI_GetAPIVersion output,1..256bytes. No default or inferred match to the header. */ readonly expectedApiVersion: string;
  /** Explicit trusted process helper override for host deployments;never accept this from a remote request. */ readonly bridgePath?: string;
  readonly signal?: AbortSignal;
  /** Default30s,max120s. Hung native work stays in the owned process. */ readonly timeoutMs?: number;
  /** Default2s,max30s,bounded wait before termination. OS exit may still be pending when this returns. */ readonly closeTimeoutMs?: number;
}
export interface DsiSdkRuntimeReport {
  readonly profile: "dsi-public-1.13.1-runtime-probe";
  readonly declarationHeaderVersion: "1.13.1";
  /** Original bounded C string bytes excluding its NUL terminator;owned copy. */ readonly apiVersionBytes: Uint8Array;
  readonly apiVersion: string;
  readonly librarySha256: string;
  readonly platform: "win32" | "linux";
  readonly pointerBits: 64;
  readonly byteOrder: "little";
  readonly cIntBits: 32;
  readonly cSizeTBits: 64;
  readonly cLongBits: 32 | 64;
  /** Only these two verified signatures were bound and called. No headset is created. */ readonly probeExports: readonly [
    "DSI_GetAPIVersion",
    "DSI_Error",
  ];
  /** Complete disjoint partition of115reviewed names. Optional missing symbols do not make the probe fail. */ readonly availableExports: readonly DsiSdkExport[];
  readonly missingExports: readonly DsiSdkExport[];
  readonly deviceOpened: false;
  readonly vendorPythonImported: false;
  readonly installedBinaryAbiAccepted: false;
  readonly close: {
    readonly forced: boolean;
    readonly processExited: boolean;
    readonly deviceOpened: false;
  };
}
/** Explicit local version/export inventory,not acquisition or device acceptance.
 * Fingerprint first,then inspect in one killable C owner over canonical wire v1;
 * always close the process. No serial port/headset/SDK installer is opened.
 */
export declare function inspectDsiSdkRuntime(
  options: DsiSdkRuntimeOptions,
): Promise<DsiSdkRuntimeReport>;
export interface DsiSdkNativeOptions extends DsiSdkRuntimeOptions {
  readonly source: Readonly<SourceIdentity>;
  /** Explicit printable ASCII serial port;no environment/default selection. */ readonly port: string;
  readonly expectedSerial: number;
  /** Readback pins,not requested configuration changes. C1.13.1 has no reviewed ConfigureADC binding. */ readonly expectedSampleRateHz: number;
  readonly expectedFilterMode: number;
  /** Explicit native montage/reference strings and autoswap choice. Empty reference is an explicit native-default choice. */ readonly montage: string;
  readonly reference: string;
  readonly autoswap: boolean;
  /** Explicit native signal/impedance buffer durations,0.001..60seconds. Startup flush is limited to this owned session. */ readonly signalBufferSeconds: number;
  readonly impedanceBufferSeconds: number;
  /** Host callback FIFO,default1024,max4096samples and524288total double values/4MiB. Overflow fails visibly. */ readonly queueSamples?: number;
  /** Default128,max4096,at most queueSamples. */ readonly batchSamples?: number;
  readonly maxValues?: number;
  readonly maxRetainedBytes?: number;
  /** Default5s,max120s;parent request deadline remains independent. */ readonly firstDataTimeoutMs?: number;
  /** Idle owner lease,default30s,max60s. No background keepalive. */ readonly leaseMs?: number;
}
export interface DsiSdkNativeStatus {
  readonly isConnected: number;
  readonly secondsSinceConnection: number;
  /** Original size_t counters,not an inferred exact transport/device loss estimate. */ readonly bufferedSamples: bigint;
  readonly overflowedSamples: bigint;
  readonly channels: readonly {
    readonly channelIndex: number;
    readonly capacitySamples: bigint;
    readonly bufferedSamples: bigint;
    readonly overflowedSamples: bigint;
  }[];
}
export interface DsiSdkNativeClose {
  readonly forced: boolean;
  readonly processExited: boolean;
  /** Native fields may be absent after a forced/unacknowledged exit. */ readonly deviceOpened?: boolean;
  readonly callbackDetached?: boolean;
  readonly acquisitionStopAttempted?: boolean;
  readonly acquisitionStopAcknowledged?: boolean;
  readonly disconnected?: boolean;
  readonly handleClosed?: boolean;
  readonly hostOverflowed?: boolean;
  readonly observedCallbacks?: bigint;
  readonly highWaterSamples?: number;
  readonly errors?: readonly {
    readonly operation: string;
    readonly bytes: Uint8Array;
  }[];
  /** No on-card recording command is issued or state inferred. */ readonly standaloneRecordingStopped: false;
}
export interface DsiSdkNativeSession extends DsiSdkConnection {
  readonly ready: Promise<{ readonly metadata: Readonly<DsiSdkMetadata> }>;
  read(): Promise<DsiSdkChunk | null>;
  metadata(): Readonly<DsiSdkMetadata>;
  /** Original pre-open version/export inspection;deviceOpened:false describes that probe phase. */ runtime(): Omit<
    DsiSdkRuntimeReport,
    "close"
  >;
  getStatus(): Promise<DsiSdkNativeStatus>;
  readonly lastFailure?: DsiSdkNativeError;
  stats(): {
    readonly pending: boolean;
    readonly processExited: boolean;
    readonly receiveBufferBytes: number;
    readonly pendingOperations: number;
    readonly maxPendingOperations: 16;
    readonly stderrBytes: number;
  };
  close(): Promise<DsiSdkNativeClose>;
}
/** One explicitly owned foreground C acquisition process;no native background thread or hidden resampler. */
export declare function createDsiSdk(
  options: DsiSdkNativeOptions,
): DsiSdkNativeSession;
/** Minimal common setup with literal selected EEG/EMG/ECG/EOG getters and exact .api.connection() hints. */
export declare function dsiSdkDevice<const S extends DsiSdkSelection>(
  selection: S,
  options: Omit<DsiSdkNativeOptions, "signal">,
): ReturnType<typeof dsiSdkSourceDevice<S, DsiSdkNativeSession>>;
