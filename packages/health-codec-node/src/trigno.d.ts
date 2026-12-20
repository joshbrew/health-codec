import { trignoDevice as defineTrigno } from "health-codec/local/trigno";
import type {
  TrignoClientOptions,
  TrignoConnection,
  TrignoCloseReport,
  TrignoPort,
  TrignoMetricMapping,
} from "health-codec/local/trigno";
import type { HealthMetric } from "health-codec/api";
export interface TrignoNodeOptions extends Omit<
  TrignoClientOptions,
  "connectControl" | "connectData"
> {
  /** Trusted operator-selected IP literal;default127.0.0.1. No DNS or browser-supplied discovery. */ readonly host?: string;
  readonly commandPort?: number;
  readonly dataPorts?: Readonly<Partial<Record<TrignoPort, number>>>;
  /** SDK sockets are paused/bounded;default1MiB. Acquisition may outlive backpressure;native/device loss remains unknown. */ readonly maxBufferedBytes?: number;
  readonly startupTimeoutMs?: number;
  readonly closeTimeoutMs?: number;
}
export interface TrignoWorkerCloseReport extends TrignoCloseReport {
  readonly forced: boolean;
}
export interface TrignoSession extends Omit<TrignoConnection, "close"> {
  close(): Promise<TrignoWorkerCloseReport>;
}
/** Worker-owned native TCP protocol,read/control lanes and original float bytes. Imports remain inert. */
export declare function createTrignoSession(
  options: TrignoNodeOptions,
): TrignoSession;
export declare function trignoDevice<const Mapping extends TrignoMetricMapping>(
  mapping: Mapping,
): ReturnType<
  typeof defineTrigno<Mapping, Omit<TrignoNodeOptions, "ports">, TrignoSession>
>;
