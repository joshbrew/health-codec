import type { SourceIdentity } from "health-codec";
import type {
  LabChartConnection,
  LabChartDocument,
  LabChartMapping,
  LabChartError,
  labChartSourceDevice,
} from "health-codec/local/powerlab";
export interface LabChartOptions {
  /** Explicit existing Python 3.10–3.15 executable; host-installed pywin32==312 and Windows LabChart8 are separate prerequisites. */ readonly pythonExecutable: string;
  /** Trusted host interpreter/launcher arguments only; not configurable by remote setup requests. No shell is used. */ readonly pythonArgs?: readonly string[];
  /** Absolute FullName of the already-open saved document. Attaches to existing running application only; never opens/creates a document. */ readonly documentFullName: string;
  readonly source: SourceIdentity;
  /** Native one-based channel numbers; max64, unique. A common factory derives these from its metric mapping. */ readonly channels: readonly number[];
  /** Native one-based record number. Fixed for the session; no automatic block following. */ readonly recordNumber: number;
  /** One-based first requested tick; default 1. Not an inferred source timestamp. */ readonly startTick?: number;
  /** Default record-snapshot fixes the initial record extent. follow-record reads appended ticks and stays idle until closed. */ readonly mode?:
    "record-snapshot" | "follow-record";
  /** Per aggregate pull:default 256, max4096; channels*ticks must fit maxValues. */ readonly ticksPerRead?: number;
  /** Aggregate numeric return bound:default/max16384. Native return counts are not assumed equal to requested ticks. */ readonly maxValues?: number;
  /** Explicit optional basic COM callback subscription. No data polling occurs in those callbacks. */ readonly events?: boolean;
  /** Callback queue:default 256, max1024; overflow fails closed. */ readonly maxBufferedEvents?: number;
  /** Callback text/metadata budget:default 1MiB,4096..1MiB. */ readonly maxEventBytes?: number;
  /** Each native operation/startup deadline:default 5000,1..300000ms; no retry. */ readonly timeoutMs?: number;
  /** Helper release/exit deadline:default 2000,1..30000ms; then terminate only the owned helper. */ readonly closeTimeoutMs?: number;
  readonly signal?: AbortSignal;
}
export interface LabChartSession extends LabChartConnection {
  readonly descriptor: Readonly<{
    document: Readonly<LabChartDocument>;
    snapshotTicks: number;
    pywin32Version: "312";
    pythonVersion: readonly number[];
    events: boolean;
  }>;
  readonly lastFailure: LabChartError | undefined;
  stats(): Readonly<{
    calls: number;
    receivedBytes: number;
    stderrBytes: number;
    closed: boolean;
    processExited: boolean;
  }>;
  /** Releases the owned sink/references/helper only. Never calls source Quit/Close/StopSampling or changes outputs. */
  close(): Promise<{
    readonly forced: boolean;
    readonly processExited: boolean;
    readonly eventSinkClosed: boolean;
    readonly applicationClosed: false;
    readonly acquisitionStopped: false;
    /** Preserved after common teardown through .api.lastCloseResult;never contains native exception text. */
    readonly failure?: {
      readonly code: LabChartError["code"];
      readonly hresult?: number;
    };
  }>;
}
/** Read-only isolated STA bridge using canonical wire v1. No SDK/runtime/driver is downloaded or installed. */
export function openLabChart(
  options: LabChartOptions,
): Promise<LabChartSession>;
/** Familiar getters for explicit one-based channel mappings; only literal events:true adds getEvents.
 * Runtime, document, record, mode and source ownership are pinned in trusted registration, not common setup input. */
export function labChartDevice<
  const M extends LabChartMapping,
  const E extends boolean = false,
>(
  mapping: M,
  options: Omit<LabChartOptions, "channels" | "signal" | "events"> & {
    readonly events?: E;
  },
): ReturnType<
  typeof labChartSourceDevice<M, Record<string, never>, LabChartSession, E>
>;
