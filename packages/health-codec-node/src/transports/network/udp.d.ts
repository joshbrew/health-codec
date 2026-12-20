import type {
  DatagramPort,
  DuplexDatagramPort,
} from "health-codec/local/datagrams";
export interface SelectedUdpOptions {
  /** Optional explicit IPv4 multicast group/interface. Joins after bind and releases with the owned socket;no discovery or version negotiation. */
  readonly multicast?: {
    readonly group: string;
    readonly interfaceAddress: string;
  };
  /** Explicit local IP literal. Port0 requests an OS-assigned listener port. */
  readonly localAddress: string;
  readonly localPort: number;
  /** Required sender IP,optional exact sender port. Attribution filter,not protocol authentication. */
  readonly remote: { readonly address: string; readonly port?: number };
  readonly signal?: AbortSignal;
  readonly timeoutMs?: number;
  readonly closeTimeoutMs?: number;
  readonly maxDatagramBytes?: number;
  readonly maxBufferedBytes?: number;
  readonly maxBufferedDatagrams?: number;
  /** null waits without an idle timer;the owning protocol feed still has its whole-read deadline. */
  readonly readTimeoutMs?: number | null;
}
export interface SelectedUdpReceiver extends DatagramPort {
  address(): { readonly address: string; readonly port: number };
  stats(): {
    readonly received: number;
    readonly delivered: number;
    readonly rejectedPeers: number;
    readonly bufferedDatagrams: number;
    readonly bufferedBytes: number;
  };
}
export type SelectedUdpDuplexOptions = Omit<
  SelectedUdpOptions,
  "remote" | "multicast"
> & {
  readonly remote: { readonly address: string; readonly port: number };
};
export interface SelectedUdpDuplex
  extends SelectedUdpReceiver, DuplexDatagramPort {}
/** Internal fixed-destination duplex owner. No device protocol or automatic requests. */
export function openSelectedUdpDuplex<E extends Error>(
  input: SelectedUdpDuplexOptions,
  ErrorType: new (
    code: import("health-codec/local/datagrams").DatagramErrorCode,
  ) => E,
): SelectedUdpDuplex;
/** Internal transport configuration snapshot shared by the source factories. */
export function snapshotSelectedUdpOptions(
  input: SelectedUdpOptions,
): SelectedUdpOptions;
