import type { SourceIdentity } from "health-codec";
import type {
  NeuroelectricsTcpLayout,
  NeuroelectricsTcpSession,
} from "health-codec/local/neuroelectrics/tcp";
import { neuroelectricsTcpSourceDevice } from "health-codec/local/neuroelectrics/tcp";
export interface NeuroelectricsTcpNativeOptions<W extends boolean = false> {
  /** Explicit trusted IP literal; no DNS or discovery. Raw NIC TCP has no TLS/device authentication. */ readonly host: string;
  /** Host-selected NIC data/marker port; no implicit1234 default. Not the remote stimulation/control port. */ readonly port: number;
  /** Host-attested wearer/device identity. Use a fresh connectionId for each new stream; sample indices restart at zero. */ readonly source: SourceIdentity;
  readonly signal?: AbortSignal;
  /** Default15s,max300s per core open/read/write operation. */ readonly timeoutMs?: number;
  /** Default2s,max30s bounded close wait. Native stop is not established by socket close. */ readonly closeTimeoutMs?: number;
  /** Default64KiB,max1MiB copied chunks. */ readonly maxChunkBytes?: number;
  /** Paused socket buffer,default1MiB,max64MiB. Peer overflow closes visibly. */ readonly maxBufferedBytes?: number;
  /** Default128,max4096,combined raw bytes/decoded words capped4MiB. */ readonly batchSamples?: number;
  /** Enables only native marker writes; absent/false removes writeMarker from the returned type and object. */ readonly markerWrites?: W;
}
/** Connects only the explicit socket,without starting NIC recording or stimulation. */
export function createNeuroelectricsTcp<const W extends boolean = false>(
  layout: NeuroelectricsTcpLayout,
  options: NeuroelectricsTcpNativeOptions<W>,
): Promise<NeuroelectricsTcpSession<W>>;
/** Inert typed common registration,with live EEG and optional events sharing one source cursor. Setup must be empty;endpoint/layout/identity stay host-owned. */
export function neuroelectricsTcpDevice<
  const L extends NeuroelectricsTcpLayout,
  const W extends boolean = false,
>(
  layout: L,
  options: NeuroelectricsTcpNativeOptions<W>,
): ReturnType<
  typeof neuroelectricsTcpSourceDevice<
    L,
    Record<string, never>,
    NeuroelectricsTcpSession<W>
  >
>;
