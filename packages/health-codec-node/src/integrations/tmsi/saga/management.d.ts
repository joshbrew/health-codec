import type {
  TmsiSagaRuntimeOptions,
  TmsiSagaSelection,
  TmsiSagaRuntimeInfo,
  TmsiSagaClose,
  TmsiSagaNativeError,
  TmsiSagaNativeSession,
} from "../../../tmsi-saga.js";
import type {
  TmsiSagaDescriptor,
  TmsiSagaConfigurationWrite,
  TMSiDevRecList,
  TMSiDevRecCfg,
  TMSiDevRecDetails,
  TMSiDevImpReport,
  TMSiTime,
} from "health-codec/local/tmsi/saga";
export type { TmsiSagaConfigurationWrite } from "health-codec/local/tmsi/saga";
export interface TmsiSagaWriteReceipt<T> {
  /** C call acknowledged0. Not atomic persistence/readback or rollback confirmation. */ readonly nativeStatus: 0;
  readonly requested: T;
}
export interface TmsiSagaRecordingInfo {
  readonly metadata: TMSiDevRecDetails;
  /** Full allocated output buffer;the API provides no returned validity count. Check metadata.ImpAvailable and preserve original ChanNr. */ readonly impedanceBuffer: readonly TMSiDevImpReport[];
  /** Sized from current enabled impedance channels,not a proven recorded channel count. */ readonly impedanceCapacity: number;
}
export interface TmsiSagaTransferStop {
  readonly nativeStatus: 0 | null;
  readonly transferWasActive: boolean;
}
export interface TmsiSagaDownloadOptions {
  readonly fileId: number;
  /** Exact sample-set row order/width from a trusted saved recording configuration. Not inferred from current device config;wrong declarations cannot be verified by this native API. */ readonly channelIndices: readonly number[];
  readonly layoutProvenance: "host-declared-recording-layout";
  /** Default128,max4096. Fixed allocation,max256 channels/1048576values/4MiB. */ readonly batchSamples?: number;
  /** Explicit host delivery limit,1..2147483647. Reaching it does not establish file EOF. */ readonly maxSampleSets: number;
}
export type TmsiSagaRecordingLayout = Required<TmsiSagaDownloadOptions>;
export interface TmsiSagaStoredChunk {
  readonly fileId: number;
  readonly channelIndices: readonly number[];
  readonly layoutProvenance: "host-declared-recording-layout";
  readonly sequence: number;
  readonly receivedTimeNs: bigint;
  readonly sampleCount: number;
  /** Actual stored native tag3;never exposed as a live signal getter. */ readonly dataType: 3;
  /** Original sample-major Float32 words,no physical conversion. Receipt is host monotonic time,no UTC. */ readonly samples: Float32Array;
}
export type TmsiSagaTransferStatus = TmsiSagaRecordingLayout & {
  readonly deliveredSampleSets: number;
  readonly sequence: number;
};
export interface TmsiSagaManagementClose extends TmsiSagaClose {
  readonly recordingTransferStopStatus?: number | null;
  readonly recordingTransferStopAttempted?: boolean;
  /** Only file transfer,never standalone acquisition/SD-recording state. */ readonly recordingTransferStopped?: boolean;
}
/** Idle management is mutually exclusive with live acquisition in the same SAGA coordinator. No live stream starts at open. */
export interface TmsiSagaManagementSession {
  readonly ready: Promise<{
    readonly runtime: TmsiSagaRuntimeInfo;
    readonly descriptor: TmsiSagaDescriptor;
  }>;
  readonly closed: boolean;
  readonly lastFailure: TmsiSagaNativeError | undefined;
  runtime(): TmsiSagaRuntimeInfo;
  /** Explicit fresh native configuration;refused during a file transfer. */ getConfiguration(): Promise<TmsiSagaDescriptor>;
  getFullStatus: TmsiSagaNativeSession["getFullStatus"];
  /** Fresh native identity/status and live-buffer counters;stored progress remains separate. */ getStatus: TmsiSagaNativeSession["getStatus"];
  getSensors: TmsiSagaNativeSession["getSensors"];
  /** Explicit full native write,idle only. No automatic persistence/reset/PIN injection or automatic readback. */ setConfiguration(
    input: TmsiSagaConfigurationWrite,
  ): Promise<TmsiSagaWriteReceipt<TmsiSagaConfigurationWrite>>;
  /** Native civil fields exactly as supplied;no host-clock/timezone conversion. */ setClock(
    clock: TMSiTime,
  ): Promise<TmsiSagaWriteReceipt<TMSiTime>>;
  getRecordingConfiguration(): Promise<TMSiDevRecCfg>;
  /** Full native scheduled/ambulatory config including raw patient/annotation bytes. No host scheduling/poller. */ setRecordingConfiguration(
    configuration: TMSiDevRecCfg,
  ): Promise<TmsiSagaWriteReceipt<TMSiDevRecCfg>>;
  /** One C list call,default128,max2000 slots;atCapacity warns completeness is unknown. Native excessive returned count fails. */ getRecordings(
    capacity?: number,
  ): Promise<{
    readonly recordings: readonly TMSiDevRecList[];
    readonly capacity: number;
    readonly atCapacity: boolean;
  }>;
  /** Native API requires starting then stopping a file transfer to obtain details. No samples consumed;not a passive metadata query. */ inspectRecording(
    fileId: number,
  ): Promise<
    TmsiSagaRecordingInfo & { readonly transferStop: TmsiSagaTransferStop }
  >;
  /** Explicit native transfer,from file start;no live sampling. Layout is host-declared,not device-attested. */ startRecordingDownload(
    options: TmsiSagaDownloadOptions,
  ): Promise<
    TmsiSagaRecordingInfo & { readonly layout: TmsiSagaRecordingLayout }
  >;
  /** One exclusive stored cursor;null means native buffer empty or host limit reached,not EOF. */ readRecording(): Promise<TmsiSagaStoredChunk | null>;
  getRecordingTransferStatus(): Promise<TmsiSagaTransferStatus | null>;
  stopRecordingDownload(): Promise<TmsiSagaTransferStop>;
  stats: TmsiSagaNativeSession["stats"];
  close(): Promise<TmsiSagaManagementClose>;
}
/** Pins explicit runtime+recorder+dock identity,opens an idle owner and lazily binds six control/SD symbols. No generic physiological getters on this idle workflow. */
export function openTmsiSaga(
  options: TmsiSagaRuntimeOptions & TmsiSagaSelection,
): TmsiSagaManagementSession;
