import type { OpenIgtMessage } from "health-codec/clinical/openigtlink";
import {
  intersonRfDevice,
  type IntersonRfFormat,
  type IntersonRfSource,
  type IntersonRfDeviceOptions,
  type IntersonRfPacket,
} from "health-codec/local/interson";
import type { OpenIgtTcpOptions, OpenIgtTcpConnection } from "./openigtlink.js";
/** Full unedited protocol message,including original endian/wire/metadata/clocks. readTimeMs is host time,not acquisition time. */
export interface IntersonOpenIgtLinkNative {
  readonly message: OpenIgtMessage;
  readonly readTimeMs: number;
}
export interface IntersonOpenIgtLinkSource<
  F extends IntersonRfFormat = IntersonRfFormat,
> extends IntersonRfSource<F, IntersonOpenIgtLinkNative> {
  readonly api: {
    /** Exact native protocol/byte-port tools remain available. Mixing raw reads/writes with managed delivery invalidates ordering/receive-only guarantees. */ connection(): OpenIgtTcpConnection;
  };
  /** One receive at a time; competing reads reject busy without closing the active reader.
   * The signal applies only to this call. Aborting an active receive closes the owned TCP source;
   * a completed/pre-aborted call cannot cancel a later receive. */
  read(
    signal: AbortSignal,
  ): Promise<IntersonRfPacket<IntersonOpenIgtLinkNative>>;
  close(): Promise<{ forced: boolean }>;
}
export interface IntersonOpenIgtLinkOptions<
  F extends IntersonRfFormat = IntersonRfFormat,
> extends OpenIgtTcpOptions {
  /** Host-selected RF callback contract;not model/firmware detection. */ readonly format: F;
  /** Required exact selected IMAGE name,1..20 printable ASCII characters. Other messages are preserved as events. */ readonly deviceName: string;
}
export type IntersonOpenIgtLinkSetup = Readonly<Record<string, never>>;
export interface IntersonOpenIgtLinkDeviceOptions<
  F extends IntersonRfFormat = IntersonRfFormat,
>
  extends
    Omit<IntersonOpenIgtLinkOptions<F>, "signal">,
    Omit<
      IntersonRfDeviceOptions<
        IntersonOpenIgtLinkSetup,
        F,
        IntersonOpenIgtLinkSource<F>
      >,
      "open"
    > {}
/** Explicit IP/port/name/format receive-only source. INT16/full frame required;big-endian pixels normalize to callback little-endian while native wire stays intact. */
export function connectIntersonOpenIgtLink<const F extends IntersonRfFormat>(
  options: IntersonOpenIgtLinkOptions<F>,
): Promise<IntersonOpenIgtLinkSource<F>>;
/** Familiar native imaging/events/profile handles with a pinned endpoint. Installs no PLUS/.NET/scanner SDK.
 * Native message snapshot budget defaults2MiB;source/open/read/cleanup and protocol limits remain separate. */
export function intersonOpenIgtLinkDevice<const F extends IntersonRfFormat>(
  options: IntersonOpenIgtLinkDeviceOptions<F>,
): ReturnType<
  typeof intersonRfDevice<
    IntersonOpenIgtLinkSetup,
    F,
    IntersonOpenIgtLinkSource<F>
  >
>;
