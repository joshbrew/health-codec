import type {
  EmotiBitDatagramPort,
  EmotiBitOptions,
  EmotiBitMetric,
  EmotiBitPacket,
  EmotiBitHello,
  EmotiBitPong,
  EmotiBitPowerMode,
  EmotiBitCommandReceipt,
  emotiBitDevice,
} from "health-codec/local/emotibit";
export interface EmotiBitWifiOptions {
  /** Explicit IPv4 interface and selected device only;no broadcast,subnet scan,DNS or takeover. */ readonly localAddress: string;
  readonly device: {
    readonly address: string;
    readonly deviceId: string;
    readonly advertisingPort?: number;
  };
  /** Host ports;0 requests OS allocation. Device sends data from the advertised data port on its own address. */ readonly dataPort?: number;
  readonly controlPort?: number;
  readonly signal?: AbortSignal;
  /** Whole HE/HH→EC→incoming TCP+matching PO startup. Default5s,max5min. */ readonly timeoutMs?: number;
  /** Native resource/in-flight cleanup budget,default2s;1–30000ms. Forced cleanup quarantines the selected endpoint lease. */
  readonly closeTimeoutMs?: number;
  /** Default500ms;one bounded ping service,not a sample poll. */ readonly pingIntervalMs?: number;
  /** Default3s,greater than2ping intervals and below audited firmware10s. */ readonly heartbeatTimeoutMs?: number;
  /** HE/EC retry interval,default250ms;20–2000ms,within the whole startup budget. */
  readonly retryIntervalMs?: number;
  /** Defaultnormal sends MN only after all pairing checks;unchanged sends no startup power command. Never starts SD recording. */ readonly startupMode?:
    "normal" | "unchanged";
  /** UDP queue default256;1–4096datagrams. Capacity faults instead of evicting old samples. */
  readonly maxBufferedDatagrams?: number;
  /** Queued raw UDP bytes,default1MiB;32bytes–16MiB. */
  readonly maxBufferedBytes?: number;
  /** Single UDP message limit,default/maximum65507;minimum32bytes. */
  readonly maxDatagramBytes?: number;
  /** Native packets per UDP message,default256;1–4096. */
  readonly maxPacketsPerDatagram?: number;
  /** Separate TCP-native-log queue,default64;1–4096records. Consume with readControl(). */
  readonly maxControlMessages?: number;
  /** Queued raw TCP record bytes,default256KiB;32bytes–16MiB. LF assembly has a separate fixed65507-byte bound. */
  readonly maxControlBytes?: number;
  /** Valid native RD requests are serviced with a correlated AK while the session is active. Omit this callback to send no host TL/TU clock values.
   * Explicitly supplied strings must use native YYYY-MM-DD_HH-MM-SS-ffffff format. No host time is generated or mapped onto sensor samples implicitly.
   * The callback is bounded by timeReplyTimeoutMs and receives the owned lifetime signal. */
  readonly timeSource?: (request: {
    readonly requested: readonly string[];
    readonly packet: EmotiBitPacket;
    readonly signal: AbortSignal;
  }) =>
    | { readonly TL?: string; readonly TU?: string }
    | Promise<{ readonly TL?: string; readonly TU?: string }>;
  /** Default75ms,max95ms against firmware100ms sync wait;real scheduling/network acceptance remains necessary. */ readonly timeReplyTimeoutMs?: number;
}
export interface EmotiBitWifiCloseReport {
  readonly forced: boolean;
  readonly disconnectSent: boolean;
  readonly nativeAcquisitionStopped: false;
  /** Existing SD activity is not confirmed/stopped by this protocol,including activity predating this session. */
  readonly recordingMayContinue: true;
  /** This session attempted RB;an RE write does not clear that history or confirm SD completion. */
  readonly recordingRequested: boolean;
  readonly discardedDatagrams: number;
  readonly discardedBytes: number;
}
export interface EmotiBitWifiSession extends EmotiBitDatagramPort {
  /** Resolves after selected pairing and optional MN write;rejects and releases channels on startup fault. */
  readonly ready: Promise<void>;
  readonly closed: boolean;
  /** Latest handshake evidence/actual host ports. DI/IP/port checks do not establish cryptographic identity. */
  info(): {
    readonly phase: "opening" | "hello" | "connecting" | "ready" | "closed";
    readonly hello: EmotiBitHello | undefined;
    readonly pong: EmotiBitPong | undefined;
    readonly dataPort: number | undefined;
    readonly controlPort: number | undefined;
    readonly lastAdvertisingSent: Uint8Array | undefined;
  };
  /** Session-local counters and current bounded queues;these do not prove complete native sample capture. */
  stats(): {
    readonly received: number;
    readonly delivered: number;
    readonly rejectedPeers: number;
    readonly bufferedDatagrams: number;
    readonly bufferedBytes: number;
    readonly pings: number;
    readonly connectAttempts: number;
    readonly timeRequests: number;
    readonly coalescedTimeRequests: number;
    readonly controlMessages: number;
  };
  /** Native TCP commands confirm local write only. No device ACK is invented. Wireless-off/hibernate also release the local session after writing. */
  setPower(mode: EmotiBitPowerMode): Promise<EmotiBitCommandReceipt>;
  /** Explicit SD mutation. Safe basename required;vendor may append/replace an existing file. Native SD acceptance must be checked from later raw status. */
  startRecording(name: string): Promise<EmotiBitCommandReceipt>;
  /** Sends RE only;the receipt cannot confirm SD completion,stop or flush. */
  stopRecording(): Promise<EmotiBitCommandReceipt>;
  /** Nonblocking native TCP record inspection. Advertisement snapshots are available on info();not duplicated into this queue. */
  readControl(): EmotiBitPacket | undefined;
  /** Idempotent bounded release;ED only for confirmed ownership/settled writes. Acquisition and existing SD activity are not confirmed stopped. */
  close(): Promise<EmotiBitWifiCloseReport>;
}
/** Opens only the explicitly selected IPv4 device. Network setup begins now;await ready before reading/controlling. Imports are inert and install no backend. */
export function openEmotiBitWifi(
  options: EmotiBitWifiOptions,
): EmotiBitWifiSession;
export type EmotiBitWifiDeviceOptions = Omit<
  EmotiBitOptions,
  "openDatagrams" | "signal"
> & { readonly wifi: Omit<EmotiBitWifiOptions, "signal"> };
type Definition<M extends readonly EmotiBitMetric[]> = ReturnType<
  typeof emotiBitDevice<M>
>;
export type EmotiBitWifiDeviceDefinition<M extends readonly EmotiBitMetric[]> =
  Omit<Definition<M>, "api"> & {
    readonly api: Definition<M>["api"] & { wifi(): EmotiBitWifiSession };
    /** Familiar RPC commands;host authorization must cover the chosen physical controls. Full native session remains under .api.wifi(). */
    readonly commands: {
      setPower(input: {
        readonly mode: EmotiBitPowerMode;
      }): Promise<EmotiBitCommandReceipt>;
      startRecording(input: {
        readonly name: string;
      }): Promise<EmotiBitCommandReceipt>;
      stopRecording(): Promise<EmotiBitCommandReceipt>;
    };
  };
/** Few-line direct Wi-Fi pairing/common getters. No runtime install;source and selected IP/device identity are host-pinned. */
export function emotiBitWifiDevice<const M extends readonly EmotiBitMetric[]>(
  metrics: M,
  options: EmotiBitWifiDeviceOptions,
): EmotiBitWifiDeviceDefinition<M>;
