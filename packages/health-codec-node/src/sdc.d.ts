import type {
  SdcConnection,
  SdcDecoded,
  SdcTakeRequest,
} from "health-codec/clinical/sdc";
export interface SdcNodeOptions {
  /** Absolute interpreter with explicitly installed sdc11073==3.0.0. Never searched or downloaded. */ readonly pythonPath: string;
  /** Explicit provider transport URL. Discovery is not run. Hosted endpoints supplied by this trusted provider are followed by the SDK. */ readonly providerUrl: string;
  /** Required for HTTP synthetic/demo use. No TLS downgrade. */ readonly allowInsecureDemo?: boolean;
  /** Absolute PEM paths for mutual TLS;CA and hostname verification required. Private key values never cross the pipe. */ readonly tls?: {
    readonly keyFile: string;
    readonly certFile: string;
    readonly caFile: string;
  };
  readonly reports?: readonly SdcReportName[];
  /** Default35s,max120s;abort/deadline closes the owned process. */ readonly timeoutMs?: number;
  /** Default8MiB,max16MiB. Applied at SDK XML decode and gateway frame,not a preallocation cap on SDK network buffers. */ readonly maxMessageBytes?: number;
  /** Default64,max256. Overflow ends the connection;no silent sample drop. */ readonly maxQueueReports?: number;
  /** Default16MiB,max64MiB. */ readonly maxQueueBytes?: number;
  readonly signal?: AbortSignal;
}
export type SdcReportName =
  | "EpisodicMetricReport"
  | "EpisodicAlertReport"
  | "EpisodicComponentReport"
  | "EpisodicOperationalStateReport"
  | "EpisodicContextReport"
  | "PeriodicMetricReport"
  | "PeriodicAlertReport"
  | "PeriodicComponentReport"
  | "PeriodicOperationalStateReport"
  | "PeriodicContextReport"
  | "DescriptionModificationReport"
  | "WaveformStream"
  | "SystemErrorReport";
export interface SdcNodeConnection extends SdcConnection {
  readonly backend: {
    readonly kind: "sdc11073-python";
    readonly version: "3.0.0";
  };
  /** Snapshot fetched after subscriptions start;queued reports are retained and classified against it. */ readonly initial: SdcDecoded<"GetMdibResponse">;
  readonly reports: readonly SdcReportName[];
}
export declare const sdcRequirements: Readonly<{
  runtime: string;
  backend: "sdc11073";
  version: "3.0.0";
  install: string;
  implicitDownloads: false;
  browserNative: false;
  upstreamStatus: string;
}>;
export declare const sdcReportNames: readonly SdcReportName[];
/** One pending request;SDK threads/process are isolated. Explicit reconnect creates a new baseline;no hidden retry or identity joining. */
export declare function connectSdc(
  options: SdcNodeOptions,
): Promise<SdcNodeConnection>;

export declare function sdcDevice<
  const M extends import("health-codec/clinical/sdc").SdcMetrics = {},
>(options?: {
  readonly metrics?: M;
}): import("health-codec/clinical/sdc").SdcDefinition<
  SdcNodeOptions,
  M,
  SdcNodeConnection
>;
