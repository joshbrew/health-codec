import type { SourceIdentity } from "health-codec";
import type {
  EsphomeKnownNativePacket,
  EsphomeUnknownNativePacket,
  EsphomeNativeMessageName,
  EsphomeNativeMessage,
  esphomeNativeSchemas,
  HelloResponse,
  DeviceInfoResponse,
  EsphomeNativeError,
} from "health-codec/local/esphome/native";
import type { TcpBytePort } from "./ports.js";
type Schemas = typeof esphomeNativeSchemas;
export type EsphomeClientMessageName = {
  [N in EsphomeNativeMessageName]: Schemas[N] extends {
    readonly id: number;
    readonly direction: "client" | "both";
  }
    ? N extends "AuthenticationRequest"
      ? never
      : N
    : never;
}[EsphomeNativeMessageName];
export type EsphomeEncryption =
  | {
      readonly mode: "noise";
      /** Explicit canonical base64 or32 bytes. All-zero provisioning keys and shared-memory views reject;caller bytes are copied and retained privately through handshake only. */ readonly psk:
        string | Uint8Array;
    }
  | {
      readonly mode: "plaintext";
      /** Explicit local/private IP route only. No authenticated identity or confidentiality is asserted. */ readonly allowInsecureLocal: true;
    };
export interface EsphomeNativeOptions {
  /** Host-selected IP literal;no DNS,mDNS,discovery,proxy or reconnect. */ readonly host: string;
  /** Default6053. */ readonly port?: number;
  readonly encryption: EsphomeEncryption;
  readonly targetUserId: string;
  readonly connectionId: string;
  /** Exact expected native node name. Noise hello is rechecked through authenticated native replies. */ readonly expectedName?: string;
  /** Native colon-delimited MAC;hex case ignored only for comparison,raw labels preserved. Shared PSKs do not establish a unique physical device or patient. */ readonly expectedMac?: string;
  readonly clientInfo?: string;
  readonly signal?: AbortSignal;
  /** Default10s,total TCP+Noise+Hello+DeviceInfo;max300s. */ readonly startupTimeoutMs?: number;
  /** Default30s per active host read;null disables idle wait deadline. */ readonly readTimeoutMs?:
    number | null;
  /** Default10s cumulative network waiting on a partial frame;consumer pause excluded. */ readonly frameTimeoutMs?: number;
  /** Default10s per actual serialized socket write. */ readonly writeTimeoutMs?: number;
  /** Default2s,max30s. */ readonly closeTimeoutMs?: number;
  /** Default65,515;Noise max65,515,plaintext max65,535. Firmware can impose smaller compiled limits. */ readonly maxPayloadBytes?: number;
  /** Default64KiB,max1MiB. */ readonly maxChunkBytes?: number;
  /** Default1MiB,64KiB..16MiB of paused socket buffer. */ readonly maxBufferedBytes?: number;
  /** Default4,max64;includes the currently writing request. */ readonly maxPendingWrites?: number;
  /** Default256KiB,max8MiB;new excess work rejects before nonce consumption or queueing. */ readonly maxPendingWriteBytes?: number;
}
export interface EsphomeNativeRecord {
  readonly event: EsphomeKnownNativePacket | EsphomeUnknownNativePacket;
  readonly source: Readonly<SourceIdentity>;
  /** Final host TCP chunk receipt,not a device clock. */ readonly receivedTimeMs: number;
  /** Exact original plaintext frame or Noise ciphertext envelope. Decrypted payload stays separately in event.packet/event.message.raw. */ readonly wireBytes: Uint8Array;
  readonly security: "noise" | "plaintext";
}
export interface EsphomeNativeClose {
  readonly forced: boolean;
  readonly pendingRequests: number;
}
export interface EsphomeNativePeer {
  readonly security: "noise" | "plaintext";
  /** PSK possession and encrypted native identity-label consistency;not unique hardware/patient authentication. */ readonly authenticated: boolean;
  readonly name: string;
  readonly macAddress: string;
  readonly serverHello:
    | {
        readonly name: string;
        readonly macAddress: string;
        readonly bytes: Uint8Array;
      }
    | undefined;
  readonly hello: EsphomeNativeRecord & {
    readonly event: {
      readonly kind: "message";
      readonly name: "HelloResponse";
      readonly message: { readonly data: HelloResponse };
    };
  };
  readonly deviceInfo: EsphomeNativeRecord & {
    readonly event: {
      readonly kind: "message";
      readonly name: "DeviceInfoResponse";
      readonly message: { readonly data: DeviceInfoResponse };
    };
  };
}
export interface EsphomeNativeConnection {
  readonly api: {
    /** Privileged exact native byte port. Host direct raw reads/writes are outside framed-session ownership and can corrupt it or issue controls. */ readonly port: TcpBytePort;
  };
  readonly source: Readonly<SourceIdentity>;
  readonly peer: EsphomeNativePeer;
  readonly closed: boolean;
  readonly closeResult: EsphomeNativeClose | undefined;
  /** One cursor,one outstanding next. Demand-driven;drive it for peer ping handling. No hidden poller/reader or log/state subscription. */ readonly messages: AsyncIterableIterator<
    EsphomeNativeRecord,
    undefined
  >;
  /** Typed explicit native client/both messages;can actuate devices or change keys when requested. Does not authorize host business logic. Queue bounded;local write acknowledgement is not device/action acknowledgement. */ send<
    N extends EsphomeClientMessageName,
  >(
    name: N,
    data: EsphomeNativeMessage<N>,
  ): Promise<void>;
  close(): Promise<EsphomeNativeClose>;
  stats(): Readonly<{
    bytesRead: number;
    bytesWritten: number;
    messagesRead: number;
    messagesWritten: number;
    closed: boolean;
    ready: boolean;
    reading: boolean;
    pendingWrites: number;
    pendingWriteBytes: number;
    retainedChunkBytes: number;
    partialFrame: boolean;
    startupBufferedMessages: number;
    startupBufferedBytes: number;
  }>;
}
/** No transport/SDK is opened at import. Startup awaits native protocol1 Hello and DeviceInfo,checks expected labels,and returns the exact selected session. Abort/deadline/authentication failure owns cleanup;startup errors carry an optional closeResult receipt. */
export function connectEsphomeNative(
  options: EsphomeNativeOptions,
): Promise<EsphomeNativeConnection>;
export type EsphomeNativeStartupError = EsphomeNativeError & {
  readonly closeResult?: EsphomeNativeClose;
};
