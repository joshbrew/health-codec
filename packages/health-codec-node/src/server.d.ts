import type {
  HealthDeviceDefinition,
  HealthDeviceHandle,
  HealthMetric,
  healthGetters,
  HealthCommands,
} from 'health-codec/api';
import type { HealthRpcCommand } from 'health-codec/rpc/types';
/** Authenticated principal and explicit patient/owner routing. Neither is inferred from a device ID or accepted from request data. */
export interface HealthServerGrant {
  readonly subject: string;
  readonly targetUserId: string;
  readonly deviceIds: readonly string[];
}
export interface HealthServerAuth {
  readonly token?: string;
  readonly transport: 'http' | 'socket' | (string & {});
}
export interface HealthServerContext {
  readonly subject: string;
  readonly targetUserId: string;
  readonly sessionId: string;
  /** Immutable source attribution for native SDK setup. Does not itself grant consent or sharing. */
  source(
    deviceId: string,
    transport: string,
  ): Readonly<{ targetUserId: string; connectionId: string; deviceId: string; transport: string }>;
}
export interface HealthServerRegistration<D extends HealthDeviceDefinition = HealthDeviceDefinition> {
  readonly device: D;
  /** Trusted host-owned setup input. Remote setup() never forwards a library path, token or board selection implicitly. */
  readonly setup?: HealthDeviceDefinition extends D ? unknown : Parameters<D['setup']>[0];
  /** Explicit remote command allowlist. Omit to expose no commands; local native .api access remains unchanged. */
  readonly commands?: readonly Extract<keyof HealthCommands<D>, string>[];
  /** Explicit opt-in for user-mediated controls. Validate fields/ownership here; the default permits only configured setup. */
  readonly mapControl?: (
    operation: 'setup' | 'beginLogin' | 'completeLogin' | 'refreshToken',
    request: unknown,
    context: HealthServerContext,
  ) => unknown | Promise<unknown>;
  /** Optional request mapping for app date ranges or backend policies. Native provider query validation still applies. */
  readonly mapRead?: (
    metric: HealthMetric,
    request: unknown,
    context: HealthServerContext,
  ) => unknown | Promise<unknown>;
  /** Optional host business logic, awaited in the worker for each successful read/batch member/stream item.
   * No persistence occurs by default. Apply your consent/retention policy here; request retries are not exactly-once delivery.
   */
  readonly onReading?: (
    reading: {
      [M in HealthMetric]: Awaited<ReturnType<HealthDeviceHandle<D>[(typeof healthGetters)[M]]>>;
    }[HealthMetric],
    context: HealthServerContext,
  ) => void | Promise<void>;
}
/** Export createDevices(context) from a trusted local .mjs module. Called once per authenticated session, inside a worker. */
export type HealthServerFactory = (
  context: HealthServerContext,
) => Record<string, HealthServerRegistration> | Promise<Record<string, HealthServerRegistration>>;
/** Preserve the adapter's exact setup hints while building a host registry. No connection is opened here. */
export declare function exposeHealthDevice<D extends HealthDeviceDefinition>(
  device: D,
  setup: Parameters<D['setup']>[0],
  options?: Omit<HealthServerRegistration<D>, 'device' | 'setup'>,
): HealthServerRegistration<D>;
/** Pin service-local resource requirements to a trusted file-module registry URL.
 * Canonical-wire data only;returns a new URL without loading the registry. The
 * service supplies omitted aliases and rejects conflicting overrides before
 * starting workers. Custom registries should verify the annotation against
 * their host-owned configuration. Not an OS/distributed lock or consent grant. */
export declare function withRequiredHealthResources(moduleUrl:string|URL,resources:Readonly<Record<string,string>>):URL;
export interface HealthServiceOptions {
  readonly moduleUrl: string | URL;
  readonly authorize: (
    auth: HealthServerAuth,
  ) => HealthServerGrant | null | Promise<HealthServerGrant | null>;
  /** Default8 sessions. Ordinary and advertised reserved requests have separate maxPending lanes (default4,max32 each);terminal close stays independent. No unbounded queues. */
  readonly maxSessions?: number;
  readonly maxPending?: number;
  readonly maxStreams?: number;
  /** Whole-operation budget,default30s,max300s;explicitly increase for long averaged streams. */
  readonly timeoutMs?: number;
  /** Total worker cleanup acknowledgment budget,default3000ms,range100..60000. Choose above an adapter's native close bound. Unconfirmed cleanup retains its resource quarantine. */
  readonly cleanupTimeoutMs?: number;
  /** Idle clients close after 60s; active calls use their operation deadline. Range 1000..600000. */
  readonly idleMs?: number;
  /** Registration key -> shared resource key;snapshotted on service creation.
   * Reserve from setup until every aliased handle has confirmed disconnect,or confirmed session termination.
   * Failed cleanup retains quarantine. Trusted registry URLs may embed required
   * aliases:omission supplies those aliases and conflicting overrides reject before
   * any worker starts. These are service-local leases,not OS/distributed hardware locks. */
  readonly resourceKeys?: Readonly<Record<string, string>>;
}
/** Receipt for server-supervised cleanup; it does not assert the hardware stopped acquisition. */
export interface HealthServerCloseResult {
  /** True if any worker/native cleanup was unconfirmed, forced, or exceeded its host budget. */
  readonly forced: boolean;
}
export interface HealthService {
  /** Framework-neutral request/response adapter. Encoded reply is ready to forward as an HTTP body or socket frame. Reauthorizes before egress. */
  request(
    auth: HealthServerAuth,
    sessionId: string | undefined,
    command: HealthRpcCommand,
    options?: { signal?: AbortSignal },
  ): Promise<{ sessionId: string; bytes: Uint8Array }>;
  /** Await all session cleanup. Unconfirmed resources retain their in-service quarantine. */
  close(): Promise<HealthServerCloseResult>;
  stats(): { sessions: number; pending: number; quarantinedResources: number };
}
export declare function createHealthService(options: HealthServiceOptions): HealthService;
/** Structural Node HTTP types avoid requiring @types/node in dependency-free browser consumers. */
export interface HealthHttpRequest extends AsyncIterable<Uint8Array> {
  readonly url?: string;
  readonly method?: string;
  readonly headers: Record<string, string | string[] | undefined>;
}
export interface HealthHttpResponse {
  writableEnded: boolean;
  statusCode: number;
  setHeader(name: string, value: string): unknown;
  end(body?: Uint8Array): unknown;
  on(event: 'close', listener: () => void): unknown;
  off(event: 'close', listener: () => void): unknown;
}
export interface HealthHttpOptions {
  readonly path?: string;
  readonly allowedOrigins?: readonly string[];
  readonly maxBodyBytes?: number;
}
export declare function createHealthRequestHandler(
  service: HealthService,
  options?: HealthHttpOptions,
): (request: HealthHttpRequest, response: HealthHttpResponse) => Promise<boolean>;
export interface HealthUpgradeServer {
  on(event: 'upgrade', listener: (...args: any[]) => void): unknown;
  off(event: 'upgrade', listener: (...args: any[]) => void): unknown;
}
export declare function attachHealthSockets(
  server: HealthUpgradeServer,
  service: HealthService,
  options?: HealthHttpOptions & {
    readonly maxConnections?: number;
    readonly allowedHosts?: readonly string[];
  },
): { close(): Promise<void> };
export interface HealthDemoOptions extends Omit<HealthServiceOptions, 'authorize'> {
  /** Default false: HTTP-only needs no ws package. Opt in explicitly to load the optional ws backend and enable upgrades. */
  readonly sockets?:boolean;
  readonly ownerId?: string;
  readonly port?: number;
  readonly deviceIds: readonly string[];
  readonly allowedOrigins?: readonly string[];
}
/** Returns an ephemeral demo token. Binds 127.0.0.1 only; never stores credentials or starts acquiring automatically. */
export declare function startHealthDemoServer(options: HealthDemoOptions): Promise<{
  readonly url: string;
  readonly token: string;
  readonly service: HealthService;
  close(): Promise<HealthServerCloseResult>;
}>;
/** Dedicated HTTP/socket worker with per-session child workers. Whole-host forced cleanup is reported explicitly. */
export declare function startHealthDemoWorker(options: HealthDemoOptions): Promise<{
  readonly url: string;
  readonly token: string;
  stats(): Promise<{ sessions: number; pending: number; quarantinedResources: number }>;
  close(): Promise<HealthServerCloseResult>;
}>;
