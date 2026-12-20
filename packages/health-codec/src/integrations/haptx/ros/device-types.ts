import type {
  CallbackDeviceDefinition,
  LocalReadRequest,
} from "../../../api/callback.js";
import type {
  HealthOperationContext,
  HealthPayload,
} from "../../../api/types.js";
import type { HaptxRosDecodeOptions, HaptxRosTypes } from "./types.js";
/** Only the six published ROS2 message definitions. Service calls and vendor SDK functions are not subscription types. */
export type HaptxRosMessageName =
  | "HaptxState"
  | "BiotacNormalized"
  | "FingerBrakeState"
  | "FullHandState"
  | "TactorGroupState"
  | "TactorState";
export type HaptxRosMessageType<
  K extends HaptxRosMessageName = HaptxRosMessageName,
> = `haptx_interfaces/msg/${K}`;
export type HaptxRosFingerKey = "th" | "ff" | "mf" | "rf" | "lf";
export type HaptxRosFrames =
  | "preserve"
  | Readonly<
      Record<
        HaptxRosFingerKey,
        { readonly parent: string; readonly child: string }
      >
    >;
type BindingBase = {
  readonly id: string;
  /** Explicit resolved absolute ROS topic. No discovery,namespace expansion or sensor topic defaults. */
  readonly topic: string;
  /** Exact host-reported publisher identity,for example a canonical DDS GID. A label is not authentication. */
  readonly publisherId: string;
};
export type HaptxRosBinding = {
  [K in HaptxRosMessageName]: BindingBase & {
    readonly type: K;
  } & (K extends "HaptxState"
      ? {
          /** Explicitly preserve source frames or pin all five parent/child pairs. No coordinate conversion/calibration is inferred. */
          readonly frames: HaptxRosFrames;
        }
      : { readonly frames?: never });
}[HaptxRosMessageName];
export type HaptxRosObservation<
  K extends HaptxRosMessageName = HaptxRosMessageName,
> = {
  [T in K]: {
    readonly sourceId: string;
    readonly subscriptionId: string;
    readonly bindingId: string;
    readonly topic: string;
    readonly publisherId: string;
    readonly messageType: HaptxRosMessageType<T>;
    /** Strictly increasing safe integer across every callback in this subscription,including all topics. Never a ROS timestamp. */
    readonly sequence: number;
    /** Nondecreasing host receipt time,0..uint64max. Not ROS time,UTC or a per-sample sensor timestamp. */
    readonly receivedMonotonicNs: bigint;
    readonly message: HaptxRosTypes[T];
  };
}[K];
export interface HaptxRosOpenRequest {
  readonly sourceId: string;
  readonly bindings: readonly HaptxRosBinding[];
}
export interface HaptxRosDescriptor extends HaptxRosOpenRequest {
  readonly subscriptionId: string;
}
/** Host observation of its owned unsubscribe operation. It does not assert that the glove stopped acquiring or actuating. */
export interface HaptxRosNativeClose {
  readonly sourceId: string;
  readonly subscriptionId: string;
  readonly subscriptionsClosed: boolean;
  readonly forced: boolean;
}
export type HaptxRosCloseResult =
  | {
      readonly status: "reported";
      readonly forced: boolean;
      readonly native: HaptxRosNativeClose;
    }
  | {
      readonly status: "unconfirmed";
      readonly forced: true;
      readonly code: "source" | "format" | "deadline";
    };
export interface HaptxRosConnection {
  /** Own-data startup description checked before common readiness;must describe actual bound subscriptions. */
  readonly descriptor: HaptxRosDescriptor;
  readonly closed: boolean;
  /** Close only the owned subscriptions. Must be idempotent;abort and source failure must not leave hidden producers. */
  close(): HaptxRosNativeClose | Promise<HaptxRosNativeClose>;
}
/** Opaque common lifecycle token;the actual typed ROS connection is available only through .api.connection(). */
export interface HaptxRosSession {
  readonly closed: boolean;
  close(): Promise<void>;
}
export interface HaptxRosCallbacks<O extends HaptxRosObservation = HaptxRosObservation> {
  /** Await credit in a credit-capable producer. Unpausable callbacks must catch rejection and call fail().
   * Do not await delivery of an initial callback as a prerequisite to resolving open();the common consumer starts after readiness.
   */
  push(observation: O): Promise<void>;
  /** Source disconnect/overflow/fault is terminal. Native exception text is never forwarded to common diagnostics. */
  fail(error?: unknown): void;
}
export interface HaptxRosHost<
  C extends HaptxRosConnection = HaptxRosConnection,
  Api extends object = object,
  O extends HaptxRosObservation = HaptxRosObservation,
> {
  /** Original host-owned ROS/native tools with their exact methods and hints. Common reads never call publishers/services. */
  readonly api: Api;
  /** Subscribe only to the explicit topic/type/publisher set. No auto pairing,profile change,service call or actuator write.
   * Honor the lifetime signal throughout startup and acquisition. A rejected open may carry an own closeResult receipt,
   * as for other native hosts;otherwise cleanup remains unconfirmed until a late connection is closed.
   */
  open(
    request: HaptxRosOpenRequest,
    callbacks: HaptxRosCallbacks<O>,
    signal: AbortSignal,
  ): Promise<C>;
}
export interface HaptxRosDeviceOptions<
  H extends HaptxRosHost,
  B extends readonly HaptxRosBinding[],
> {
  readonly host: H;
  readonly sourceId: string;
  readonly bindings: B;
  readonly decode?: HaptxRosDecodeOptions;
  /** Bounded unacknowledged callbacks,default4,max64. Overflow closes the subscription. */
  readonly maxBufferedReadings?: number;
  /** Logical queue budget,default1MiB,max64MiB,independent of the per-envelope decode budget. */
  readonly maxBufferedBytes?: number;
  /** Wait for unsubscribe receipt,default5000ms,max30000ms. A timeout remains unconfirmed;late actual receipts stay observable. */
  readonly closeTimeoutMs?: number;
}
/** Startup cancellation only. Source/topic/publisher/backend settings are fixed by the factory,never by start(). */
export interface HaptxRosStartRequest {
  readonly signal?: AbortSignal;
}
type Kind<B extends readonly HaptxRosBinding[]> = B[number]["type"];
type Native<H extends HaptxRosHost> = Awaited<ReturnType<H["open"]>>;
/** Preserve backend-specific observation hints alongside the six authoritative common message contracts. */
type Observation<H extends HaptxRosHost> = Parameters<Parameters<H["open"]>[1]["push"]>[0];
type Selected<H extends HaptxRosHost, B extends readonly HaptxRosBinding[]> = HaptxRosObservation<Kind<B>> & Observation<H>;
type Pose<H extends HaptxRosHost> = HaptxRosObservation<"HaptxState"> & Observation<H>;
type Context = HealthOperationContext<HaptxRosSession>;
type EventRoutes<H extends HaptxRosHost, B extends readonly HaptxRosBinding[]> = {
  events: {
    select(r: Selected<H, B>): Selected<H, B>;
  };
};
type ActivityReader<H extends HaptxRosHost, B extends readonly HaptxRosBinding[]> = (
  request: LocalReadRequest | undefined,
  context: Context,
) => Promise<
  HealthPayload<Pose<H>, Selected<H, B>>
>;
type ActivityStream<H extends HaptxRosHost, B extends readonly HaptxRosBinding[]> = (
  request: LocalReadRequest | undefined,
  context: Context,
) => AsyncGenerator<
  HealthPayload<Pose<H>, Selected<H, B>>
>;
type Activity<H extends HaptxRosHost, B extends readonly HaptxRosBinding[]> =
  "HaptxState" extends Kind<B>
    ? number extends B["length"]
      ? { readonly getActivity?: ActivityReader<H, B> }
      : { readonly getActivity: ActivityReader<H, B> }
    : {};
/** Conditional getters follow the selected literal bindings. Events retain every selected message;activity exposes only finger transforms. */
export type HaptxRosDeviceDefinition<
  H extends HaptxRosHost,
  B extends readonly HaptxRosBinding[],
> = Omit<
  CallbackDeviceDefinition<
    HaptxRosStartRequest | undefined,
    HaptxRosSession,
    Selected<H, B>,
    EventRoutes<H, B>
  >,
  "api" | "streams"
> &
  Activity<H, B> & {
    readonly getProfile: (
      request: Record<string, never> | undefined,
      context: Context,
    ) => HealthPayload<Native<H>["descriptor"], Native<H>["descriptor"]>;
    readonly streams: CallbackDeviceDefinition<
      HaptxRosStartRequest | undefined,
      HaptxRosSession,
      Selected<H, B>,
      EventRoutes<H, B>
    >["streams"] &
      ("HaptxState" extends Kind<B>
        ? number extends B["length"]
          ? { readonly activity?: ActivityStream<H, B> }
          : { readonly activity: ActivityStream<H, B> }
        : {});
    readonly api: {
      readonly native: H["api"];
      /** Actual native connection,not a replacement client. Closing it manually requires disconnecting the common handle too. */
      connection(): Native<H>;
      stats(): ReturnType<
        CallbackDeviceDefinition<
          HaptxRosStartRequest | undefined,
          HaptxRosSession,
          Selected<H, B>,
          EventRoutes<H, B>
        >["api"]["bufferStats"]
      > & {
        readonly validated: number;
        readonly lastSequence: number;
        readonly lastReceivedMonotonicNs: bigint | undefined;
      };
      readonly lastCloseResult: HaptxRosCloseResult | undefined;
      readonly lastFailure:
        | "input"
        | "identity"
        | "format"
        | "capacity"
        | "source"
        | "closed"
        | "aborted"
        | "busy"
        | "ownership"
        | undefined;
    };
  };
