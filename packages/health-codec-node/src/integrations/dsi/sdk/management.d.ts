import type { SourceIdentity } from "health-codec";
import type {
  DsiSdkMetadata,
  DsiSdkText,
  DsiSdkSource,
} from "health-codec/local/dsi/sdk";
import type {
  DsiSdkRuntimeOptions,
  DsiSdkRuntimeReport,
  DsiSdkNativeError,
  DsiSdkNativeClose,
  DsiSdkNativeStatus,
  DsiSdkNativeSession,
} from "../../../dsi-sdk.js";
export interface DsiSdkManagementOptions extends DsiSdkRuntimeOptions {
  readonly source: Readonly<SourceIdentity>;
  readonly port: string;
  readonly expectedSerial: number;
  /** Default30s,max60s;no keepalive or background poll. */ readonly leaseMs?: number;
  /** Bounded per-headset original message FIFO,default128,max256records. Whole new records drop when full;loss counters remain visible. */ readonly maxLogRecords?: number;
  /** Default256KiB,max1MiB,min4096. A single message is at most4096bytes;oversize messages are rejected whole. */ readonly maxLogBytes?: number;
}
export interface DsiSdkNativeReceipt<T, N = null> {
  /** Error-free SDK return,not verified radio completion,persistence,or rollback. */ readonly nativeReturned: true;
  readonly requested: T;
  readonly nativeResult: N;
}
export interface DsiSdkMetadataReceipt<T, N = null> extends DsiSdkNativeReceipt<
  T,
  N
> {
  /** Fresh SDK getter snapshot after the call;not an atomic transaction or persistent hardware confirmation. */ readonly observed: Readonly<DsiSdkMetadata>;
}
export interface DsiSdkMontageWrite {
  readonly montage: string;
  readonly reference: string;
  readonly autoswap: boolean;
}
export interface DsiSdkExpressionWrite {
  readonly expression: string;
  readonly autoswap: boolean;
}
export interface DsiSdkBufferDurations {
  readonly signalSeconds: number;
  readonly impedanceSeconds: number;
}
export interface DsiSdkBufferController {
  readonly secondsBetweenUpdates: number;
  readonly smoothing: number;
  readonly P: number;
  readonly I: number;
  readonly D: number;
}
export interface DsiSdkImpedance {
  readonly source: Readonly<SourceIdentity>;
  readonly driverMode: number;
  /** Original selected source outputs in requested order. No automatic stabilization wait or quality grade. */ readonly sources: readonly {
    readonly sourceIndex: number;
    readonly source: DsiSdkSource;
    readonly value: number;
    readonly unit: "device-native";
  }[];
  /** Original common-mode fault metric,not an electrode impedance or converted unit. */ readonly commonModeFault: {
    readonly value: number;
    readonly unit: "device-native";
  };
}
export interface DsiSdkBattery {
  /** Caller-selected native signed indices,no assumed pack count or percentage conversion. Native sentinels/NaN/Inf survive. */ readonly levels: readonly {
    readonly batteryIndex: number;
    readonly value: number;
    readonly unit: "device-native";
  }[];
  readonly text: DsiSdkText;
  readonly bluetoothInitialized: number;
}
export interface DsiSdkMessageBatch {
  readonly source: Readonly<SourceIdentity>;
  readonly records: readonly {
    readonly sequence: bigint;
    readonly receivedTimeNs: bigint;
    readonly level: number;
    readonly message: DsiSdkText;
  }[];
  readonly bufferedRecords: number;
  readonly bufferedBytes: number;
  readonly capacityRecords: number;
  readonly capacityBytes: number;
  /** Host-observed callback counters,not a complete vendor/hardware log count. */ readonly observedMessages: bigint;
  readonly droppedMessages: bigint;
  readonly oversizedMessages: bigint;
  readonly copyErrors: bigint;
}
export interface DsiSdkBufferedChannel {
  readonly channelIndex: number;
  readonly samples: Float64Array;
  readonly countBefore: bigint;
  readonly countAfter: bigint;
  readonly capacity: bigint;
  readonly overflowed: bigint;
  /** No timestamp/alignment reconstruction for this destructive single-channel native FIFO read. */ readonly clock: null;
  readonly unit: "device-native";
}
export interface DsiSdkSignalsSnapshot {
  readonly source: Readonly<SourceIdentity>;
  readonly unit: "device-native";
  /** Successive native getter calls,not an aligned callback frame. CalculatedRawSignal is an SDK calculation,not ADC words. */ readonly channels: readonly {
    readonly channelIndex: number;
    readonly value: number;
    readonly calculatedRawValue: number;
  }[];
  readonly sources: readonly {
    readonly sourceIndex: number;
    readonly value: number;
  }[];
}
export interface DsiSdkProcessingStages {
  /** At most64stages/256total channels. Opaque pointers/custom callback memory are never exposed. */ readonly stages: readonly {
    readonly stageIndex: number;
    readonly name: DsiSdkText;
    readonly channels: readonly {
      readonly channelIndex: number;
      readonly name: DsiSdkText;
      readonly expression: DsiSdkText;
    }[];
  }[];
}
export interface DsiSdkManagementClose extends DsiSdkNativeClose {
  readonly messageCallbackDetached?: boolean;
  readonly impedanceStopAttempted?: boolean;
  readonly impedanceStopAcknowledged?: boolean;
  readonly analogResetReleaseAttempted?: boolean;
  readonly analogResetReleased?: boolean;
  /** Remaining bounded messages retained even when the caller did not drain them before close. */ readonly messages?: DsiSdkMessageBatch;
}
export interface DsiSdkManagementSession {
  readonly source: Readonly<SourceIdentity>;
  readonly closed: boolean;
  readonly lastFailure?: DsiSdkNativeError;
  /** Connection/identity/current metadata and log subscription only. No montage,buffer,impedance,reset or acquisition write. */ readonly ready: Promise<{
    readonly metadata: Readonly<DsiSdkMetadata>;
  }>;
  /** Admitted/local snapshot;getConfiguration performs fresh native queries. Empty montage is valid while idle. */ metadata(): Readonly<DsiSdkMetadata>;
  runtime(): Omit<DsiSdkRuntimeReport, "close">;
  stats: DsiSdkNativeSession["stats"];
  getConfiguration(): Promise<Readonly<DsiSdkMetadata>>;
  getStatus(): Promise<DsiSdkNativeStatus>;
  /** Explicit foreground event processing,0..5seconds. No hidden polling/stabilization wait. */ pump(
    seconds: number,
  ): Promise<DsiSdkNativeReceipt<{ seconds: number }>>;
  startImpedance(): Promise<DsiSdkNativeReceipt<Record<string, never>>>;
  /** Explicit native stop,including unowned pre-existing driver state if requested. Cleanup only stops an owned start and never retries a failed explicit stop. */ stopImpedance(): Promise<{
    readonly nativeReturned: boolean;
    readonly wasOwned: boolean;
  }>;
  /** Defaults to current native referential-EEG sources;explicit indices can request other source outputs where SDK permits. */ getImpedance(
    sourceIndices?: readonly number[],
  ): Promise<DsiSdkImpedance>;
  queryBattery(): Promise<DsiSdkNativeReceipt<Record<string, never>>>;
  /** Passive cached/native getter values;send query and pump separately when needed. No presumed pack count. */ getBattery(
    batteryIndices: readonly number[],
  ): Promise<DsiSdkBattery>;
  getAlarms(): Promise<{ readonly count: bigint }>;
  /** remove:false peeks;remove:true explicitly consumes. Empty queue gives value:null,with original before/after counts. */ readAlarm(options: {
    readonly remove: boolean;
  }): Promise<{
    readonly countBefore: bigint;
    readonly value: number | null;
    readonly removedRequested: boolean;
    readonly countAfter: bigint;
  }>;
  clearAlarms(): Promise<DsiSdkNativeReceipt<Record<string, never>>>;
  getSourceNames(selection: number): Promise<DsiSdkText>;
  setMontage(
    options: DsiSdkMontageWrite,
  ): Promise<DsiSdkMetadataReceipt<DsiSdkMontageWrite>>;
  addMontageSource(options: {
    readonly sourceIndex: number;
  }): Promise<DsiSdkMetadataReceipt<{ sourceIndex: number }>>;
  addMontageExpression(
    options: DsiSdkExpressionWrite,
  ): Promise<DsiSdkMetadataReceipt<DsiSdkExpressionWrite>>;
  setDefaultReference(
    options: DsiSdkExpressionWrite,
  ): Promise<DsiSdkMetadataReceipt<DsiSdkExpressionWrite>>;
  setTraditionalReference(options: {
    readonly autoswap: boolean;
  }): Promise<DsiSdkMetadataReceipt<{ autoswap: boolean }, DsiSdkText>>;
  forgetMontage(): Promise<DsiSdkMetadataReceipt<Record<string, never>>>;
  useNamingScheme(options: {
    readonly scheme: string;
  }): Promise<DsiSdkMetadataReceipt<{ scheme: string }>>;
  renameSource(options: {
    readonly from: string;
    readonly to: string;
  }): Promise<DsiSdkMetadataReceipt<{ from: string; to: string }, number>>;
  /** Actual vendor-native source-alias syntax;not a compatibility alias in health-codec. */ addSourceAliases(options: {
    readonly aliases: string;
  }): Promise<DsiSdkMetadataReceipt<{ aliases: string }, number>>;
  setChannelName(options: {
    readonly channelIndex: number;
    readonly name: string;
  }): Promise<DsiSdkMetadataReceipt<{ channelIndex: number; name: string }>>;
  setSourceName(options: {
    readonly sourceIndex: number;
    readonly name: string;
  }): Promise<DsiSdkMetadataReceipt<{ sourceIndex: number; name: string }>>;
  setVerbosity(options: {
    readonly level: number;
  }): Promise<DsiSdkNativeReceipt<{ level: number }>>;
  /** Same explicit duration/rate/row request budget as acquisition;not a native heap-size guarantee. */ setBufferDurations(
    options: DsiSdkBufferDurations,
  ): Promise<DsiSdkNativeReceipt<DsiSdkBufferDurations>>;
  flushBuffers(): Promise<DsiSdkNativeReceipt<Record<string, never>>>;
  configureBatch(options: {
    readonly sampleCount: number;
    readonly targetDelaySeconds: number;
  }): Promise<
    DsiSdkNativeReceipt<{ sampleCount: number; targetDelaySeconds: number }>
  >;
  /** Explicit finite SDK values,no controller defaults or tuning/physiological interpretation applied. */ configureBufferingController(
    options: DsiSdkBufferController,
  ): Promise<DsiSdkNativeReceipt<DsiSdkBufferController>>;
  /** Hardware reset controls are explicit. Cleanup attempts release only for this owner's start/lock;no failed release retry. */ startAnalogReset(): Promise<
    DsiSdkNativeReceipt<Record<string, never>>
  >;
  lockAnalogReset(): Promise<DsiSdkNativeReceipt<Record<string, never>>>;
  releaseAnalogReset(): Promise<DsiSdkNativeReceipt<Record<string, never>>>;
  /** Explicit shutdown request;may lose connectivity. Native return is not proof of power-off. */ shutdown(): Promise<
    DsiSdkNativeReceipt<Record<string, never>>
  >;
  getSignals(): Promise<DsiSdkSignalsSnapshot>;
  readBufferedChannel(options: {
    readonly channelIndex: number;
    readonly maxSamples: number;
  }): Promise<DsiSdkBufferedChannel>;
  flushChannelBuffer(options: {
    readonly channelIndex: number;
  }): Promise<DsiSdkNativeReceipt<{ channelIndex: number }>>;
  getProcessingStages(): Promise<DsiSdkProcessingStages>;
  /** Drain up to256whole records,default128;no implicit native event pump. */ readMessages(
    maxRecords?: number,
  ): Promise<DsiSdkMessageBatch>;
  close(): Promise<DsiSdkManagementClose>;
}
/** Explicit idle owner with lazy38additional symbols;acquisition remains independent of management-only exports. */
export declare function openDsiSdk(
  options: DsiSdkManagementOptions,
): DsiSdkManagementSession;
export declare const dsiSdkSourceSelections: Readonly<{
  activeSensors: 1;
  ignoredSensors: 2;
  unconnectedSensors: 4;
  reference: 8;
  triggers: 16;
  clocks: 32;
  commonModeSignal: 64;
  nullSignal: 128;
  triggerBits: 256;
  connectedSensors: 3;
  allSensors: 7;
  default: 23;
  everything: 65535;
}>;
