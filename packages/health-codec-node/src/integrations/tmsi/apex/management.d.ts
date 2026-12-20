import type {
  TmsiApexRuntimeOptions,
  TmsiApexDeviceSelection,
  TmsiApexRuntimeInfo,
  TmsiApexClose,
  TmsiApexNativeError,
  TmsiApexNativeSession,
} from "../../../tmsi-apex.js";
import type {
  TmsiApexDescriptor,
  TmsiApexRecordingDescriptor,
  TMSiDevSamplingCfg,
  TMSiTime,
  TMSiInterfaceStatus,
  TMSiDevCardRecCfg,
  TMSiDevChName,
  TMSiDevAltChName,
  TMSiDevChanRef,
  TMSiDevCardFileInfo,
  TMSiDevSetCardFileReq,
  TMSiEvent,
  TMSiDevList,
  TMSiDongleList,
} from "health-codec/local/tmsi/apex";
export interface TmsiApexWriteReceipt<T> {
  /** Original C status0 acknowledgement,not atomic persistence/readback/rollback or eventual connectivity. */ readonly nativeStatus: 0;
  readonly requested: T;
}
export interface TmsiApexDownloadOptions {
  readonly fileId: number;
  /** Original uint32 native StartCounter,default0;no clock/UTC/offset reinterpretation or inferred wrap. */ readonly startCounter?: number;
  /** Explicit native uint32 request/delivery limit,1..4294967295;reaching it does not attest whole-file EOF. */ readonly numberOfSamples: number;
  /** Default128,max4096sets;native file channel count determines width,max256rows/1048576values/4MiB. */ readonly batchSamples?: number;
}
export interface TmsiApexStoredChunk {
  readonly fileId: number;
  readonly layoutProvenance: "native-file-metadata";
  /** Original stored metadata row order,including disabled/status/counter rows;independent from current live channels. */ readonly channelIndices: readonly number[];
  readonly sequence: number;
  readonly receivedTimeNs: bigint;
  readonly sampleCount: number;
  readonly dataType: 3;
  /** Original sample-major Float32 words,including integer-format NaNs/counters;no scaling,UTC,gap repair or live projection. */ readonly samples: Float32Array;
}
export type TmsiApexTransferStatus = Required<TmsiApexDownloadOptions> & {
  readonly channelIndices: readonly number[];
  readonly layoutProvenance: "native-file-metadata";
  readonly deliveredSampleSets: number;
  readonly sequence: number;
};
export interface TmsiApexManagementClose extends TmsiApexClose {
  readonly recordingTransferStopStatus?: number | null;
  readonly recordingTransferStopAttempted?: boolean;
  /** A stopped download is not a standalone recording-stop acknowledgement. */ readonly recordingTransferStopped?: boolean;
}
export type TmsiApexEventResult =
  | {
      readonly scope: "driver-global";
      readonly nativeStatus: 0;
      readonly event: TMSiEvent;
    }
  | {
      readonly scope: "driver-global";
      /** Exact enum NoEventAvailable(0x03001012),or wrapper-prose BufferError(0x03001009);ambiguity retained rather than relabeled success. */ readonly nativeStatus:
        0x03001012 | 0x03001009;
      readonly event: null;
    };
/** Idle management,mutually exclusive with live acquisition in this APEX coordinator. No live sampler/reset/write at readiness. */
export interface TmsiApexManagementSession {
  readonly ready: Promise<{
    readonly runtime: TmsiApexRuntimeInfo;
    readonly descriptor: TmsiApexDescriptor;
  }>;
  readonly closed: boolean;
  readonly lastFailure: TmsiApexNativeError | undefined;
  runtime(): TmsiApexRuntimeInfo;
  /** Fresh complete native descriptor;not the acquisition session's cached startup getter. Idle only. */ getConfiguration(): Promise<TmsiApexDescriptor>;
  getStatus: TmsiApexNativeSession["getStatus"];
  getPowerStatus: TmsiApexNativeSession["getPowerStatus"];
  /** Native USB1/Bluetooth6 status query;defaults to the selected open interface. No transport switch. */ getInterfaceStatus(
    interfaceId?: 1 | 6,
  ): Promise<TMSiInterfaceStatus>;
  getClock: TmsiApexNativeSession["getClock"];
  getCardStatus: TmsiApexNativeSession["getCardStatus"];
  /** Complete BaseSampleRate/ImpedanceLimit/LiveImpedance native fields,no injected defaults. */ setConfiguration(
    configuration: TMSiDevSamplingCfg,
  ): Promise<TmsiApexWriteReceipt<TMSiDevSamplingCfg>>;
  /** Original signed16 civil clock words,no host/timezone conversion. */ setClock(
    clock: TMSiTime,
  ): Promise<TmsiApexWriteReceipt<TMSiTime>>;
  getRecordingConfiguration(): Promise<TMSiDevCardRecCfg>;
  /** Complete native scheduled card-recording config and original annotation bytes;no host scheduler/poller. */ setRecordingConfiguration(
    configuration: TMSiDevCardRecCfg,
  ): Promise<TmsiApexWriteReceipt<TMSiDevCardRecCfg>>;
  getChannelConfiguration(): Promise<{
    readonly names: readonly TMSiDevChName[];
    readonly alternateNames: readonly TMSiDevAltChName[];
    readonly returnedCount: number;
  }>;
  /** Native ChanIdx and exact10-byte alternate names;no positional alias/UTF truncation. */ setChannelConfiguration(
    channels: readonly TMSiDevAltChName[],
  ): Promise<TmsiApexWriteReceipt<readonly TMSiDevAltChName[]>>;
  getReferenceConfiguration(): Promise<readonly TMSiDevChanRef[]>;
  /** Native IDs and signed state:-1 disabled,0 excluded,1 included. */ setReferenceConfiguration(
    channels: readonly TMSiDevChanRef[],
  ): Promise<TmsiApexWriteReceipt<readonly TMSiDevChanRef[]>>;
  /** Explicit USB1/Bluetooth6 control;disabling an interface may change connectivity after ACK. No fallback/reconnect. */ setInterfaceConfiguration(input: {
    readonly interface: 1 | 6;
    readonly control: 0 | 1;
  }): Promise<
    TmsiApexWriteReceipt<{ readonly interface: 1 | 6; readonly control: 0 | 1 }>
  >;
  /** Explicitly clears device card contents. Never called by setup,inspection,stop or cleanup. */ resetCard(): Promise<
    TmsiApexWriteReceipt<Record<string, never>>
  >;
  /** Explicit device factory defaults. No implicit reset,readback or reconnect. */ resetToFactoryDefaults(): Promise<
    TmsiApexWriteReceipt<Record<string, never>>
  >;
  /** One native query,default128/max2000slots. atCapacity warns completeness unknown;no pagination/truncation claim. */ getRecordings(
    capacity?: number,
  ): Promise<{
    readonly recordings: readonly TMSiDevCardFileInfo[];
    readonly capacity: number;
    readonly atCapacity: boolean;
  }>;
  /** Read-only native header+complete file metadata/counts. Does not start/reset a transfer. Uses recorded layout,not current live configuration. */ inspectRecording(
    fileId: number,
  ): Promise<TmsiApexRecordingDescriptor>;
  /** Explicit raw stored transfer;metadata-derived row order,original native counters and finite requested set count. */ startRecordingDownload(
    options: TmsiApexDownloadOptions,
  ): Promise<{
    readonly descriptor: TmsiApexRecordingDescriptor;
    readonly request: TMSiDevSetCardFileReq;
    readonly batchSamples: number;
  }>;
  /** One stored cursor. null is buffer empty or requested limit reached,not whole-file EOF. */ readRecording(): Promise<TmsiApexStoredChunk | null>;
  getRecordingTransferStatus(): Promise<TmsiApexTransferStatus | null>;
  stopRecordingDownload(): Promise<{
    readonly nativeStatus: 0 | null;
    readonly transferWasActive: boolean;
  }>;
  /** Driver-global destructive queue pop. Original IDs may belong to another device/dongle;not physiological events or UTC timestamps. */ getEvent(): Promise<TmsiApexEventResult>;
  /** Original uint16 buffered count,not a packet-loss/source-quality estimate. */ getEventCount(): Promise<{
    readonly scope: "driver-global";
    readonly count: number;
  }>;
  /** Explicitly clears the driver's global event queue,including other IDs. */ resetEvents(): Promise<{
    readonly scope: "driver-global";
    readonly nativeStatus: 0;
  }>;
  stats: TmsiApexNativeSession["stats"];
  close(): Promise<TmsiApexManagementClose>;
}
export function openTmsiApex(
  options: TmsiApexRuntimeOptions & TmsiApexDeviceSelection,
): TmsiApexManagementSession;
export type TmsiApexPairingOptions = TmsiApexRuntimeOptions &
  Extract<TmsiApexDeviceSelection, { readonly interface: 6 }>;
/** Explicit pre-open pairing after exact observed recorder/dongle IDs+serials. One call,one ACK,then child exit;no automatic open/retry or inferred post-pair connection state. */
export function pairTmsiApex(options: TmsiApexPairingOptions): Promise<{
  readonly runtime: TmsiApexRuntimeInfo;
  readonly device: TMSiDevList;
  readonly dongle: TMSiDongleList;
  readonly nativeStatus: 0;
  readonly close: TmsiApexClose;
}>;
