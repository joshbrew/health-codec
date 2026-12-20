import type { HaptxRosHost, HaptxRosConnection, HaptxRosDescriptor, HaptxRosNativeClose, HaptxRosObservation, HaptxRosDecodeOptions } from 'health-codec/local/haptx';
export class HaptxRosBackendError extends Error {
  constructor(code: HaptxRosBackendError['code']);
  readonly code: 'input' | 'aborted' | 'ownership' | 'closed' | 'source' | 'capacity' | 'identity' | 'format' | 'deadline' | 'unsupported' | 'backend-missing';
  readonly closeResult?: HaptxRosProcessClose;
}
/** 24 nonzero ROS2 RMW GID bytes to exact lowercase gid:<48hex>. Rejects all-zero,wrong-size or shared views. */
export function haptxRosPublisherId(bytes: Uint8Array | readonly number[]): `gid:${string}`;
export interface HaptxRosQos {
  /** KEEP_LAST history,default8,max1024. DDS history is independent of the application queue. */
  readonly depth?: number;
  readonly reliability?: 'best-effort' | 'reliable';
  readonly durability?: 'volatile' | 'transient-local';
}
export interface HaptxRosBackendOptions {
  /** Trusted absolute installed-module path or file: URL. Default:optional rclnodejs peer,resolved only in the child at startup.
   * Select the actual rclnodejs entry,not a fabricated vendor SDK. Useful for pinned installs and offline native API test doubles.
   */
  readonly runtimeModule?: string;
  /** ROS node name,default health_codec_haptx. One host owns one process at a time. */
  readonly nodeName?: string;
  /** Absolute namespace,default /health_codec. Global CLI remapping is disabled for the owned node. */
  readonly namespace?: string;
  /** ROS_DOMAIN_ID,0..232. Otherwise inherit the sourced environment. RMW/platform port constraints still apply. */
  readonly domainId?: number;
  readonly qos?: HaptxRosQos;
  /** Per-binding overrides,up to32 fixed IDs. Omitted fields inherit qos;unselected keys reject before acquisition. */
  readonly bindingQos?: Readonly<Record<string, HaptxRosQos>>;
  /** Canonical native-message decode bounds. Configure the common device's decode bounds too if expanding them. */
  readonly decode?: HaptxRosDecodeOptions;
  /** Native callbacks are unpausable. Bound all queued+in-flight records,default4,max64;overflow ends acquisition. */
  readonly maxPendingReadings?: number;
  /** Total canonical-wire queue budget,default1MiB,max8MiB,including the outstanding IPC record. */
  readonly maxPendingBytes?: number;
  /** Whole import/init/discovery timeout,default60s,max300s. */
  readonly startupTimeoutMs?: number;
  /** Wait for graph discovery after native initialization,default5s,max60s. */
  readonly discoveryTimeoutMs?: number;
  /** Check pinned publisher presence/type every100..60000ms,default1000. A disappeared source may remain cached by DDS first. */
  readonly graphCheckIntervalMs?: number;
  /** Receipt AND process-exit wait,default5s,max30s;deadline kills the child and retains uncertain ownership. */
  readonly closeTimeoutMs?: number;
}
export interface HaptxRosPublisher {
  readonly topic: string;
  readonly publisherId: `gid:${string}`;
  readonly messageType: string;
  /** Original rclnodejs graph record. Includes endpoint_gid,topic_type,node_name,node_namespace,qos_profile and distro-specific fields. */
  readonly native: Readonly<Record<string, unknown>>;
}
/** ROS middleware clocks/sequences are kept separately from host monotonic receipt time and native ROS headers. */
export interface HaptxRosMessageInfo {
  readonly sourceTimestamp: bigint;
  readonly receivedTimestamp: bigint;
  readonly publicationSequenceNumber: bigint;
  readonly receptionSequenceNumber: bigint;
  readonly publisherGid: Uint8Array;
}
/** Common message discriminants plus the original middleware metadata;available on raw and generic events/activity hints. */
export type HaptxRosRclObservation = HaptxRosObservation & { readonly ros: HaptxRosMessageInfo };
export interface HaptxRosProcessClose extends HaptxRosNativeClose {
  readonly processExited: boolean;
  readonly processExitCode: number | null;
  readonly processExitSignal: string | null;
  readonly native?: HaptxRosNativeClose & {
    readonly initialized: boolean;
    readonly nodeDestroyed: boolean;
    readonly runtimeShutdown: boolean;
  };
}
export interface HaptxRosProcessConnection extends HaptxRosConnection {
  readonly descriptor: HaptxRosDescriptor & {
    readonly backend: 'rclnodejs';
    readonly publishers: readonly HaptxRosPublisher[];
  };
  close(): Promise<HaptxRosProcessClose>;
}
export interface HaptxRosBackendApi {
  readonly runtime: Readonly<{
    client: 'rclnodejs'; reviewedVersion: '2.2.0'; isolation: 'process';
    runtimeModule?: string; nodeName: string; namespace: string;
    qos: Readonly<{ depth: number; reliability: 'best-effort' | 'reliable'; durability: 'volatile' | 'transient-local' }>;
    bindingQos: Readonly<Record<string, Readonly<Required<HaptxRosQos>>>>;
    decode: Readonly<Required<HaptxRosDecodeOptions>>;
    maxPendingReadings: number; maxPendingBytes: number; discoveryTimeoutMs: number; graphCheckIntervalMs: number;
    startupTimeoutMs: number; closeTimeoutMs: number;
  }>;
  stats(): Readonly<{ opened: number; delivered: number; stdoutBytes: number; stderrBytes: number; owned: boolean }>;
  readonly lastCloseResult: HaptxRosProcessClose | undefined;
  /** Sanitized terminal backend code. backend-missing means install the optional rclnodejs2.2.0 peer in the sourced ROS host. */
  readonly lastFailure: HaptxRosBackendError['code'] | undefined;
  /** Explicit short-lived graph query. No subscriptions,pairing or selection. inspect cleanup.forced before reusing this host.
   * Every topic must discover at least one publisher before its discovery deadline. All original endpoint records are returned.
   */
  inspectTopics(topics: readonly string[], context?: { readonly signal?: AbortSignal }): Promise<{
    readonly topics: readonly HaptxRosPublisher[];
    readonly cleanup: HaptxRosProcessClose;
  }>;
}
/** Optional passive ROS2 backend using the same common HaptxRosHost. Factory/import never downloads or initializes a backend.
 * Requires sourced ROS2,generated pinned haptx_interfaces and rclnodejs2.2.0. No glove commands or SDK driver is inferred.
 * A child process owns its ROS context. One outstanding IPC record is acknowledged only after common callback credit.
 * Caller-provided publisher IDs must match graph and per-message native GIDs. No publisher auto-selection or reconnection.
 */
export function createHaptxRosHost(options?: HaptxRosBackendOptions): HaptxRosHost<HaptxRosProcessConnection, HaptxRosBackendApi, HaptxRosRclObservation>;
