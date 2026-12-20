import type {
  EsphomeNativeOptions,
  EsphomeNativeConnection,
  EsphomeNativeRecord,
  EsphomeNativeClose,
} from "./esphome.js";
import type {
  EsphomeNativeMessage,
  EsphomeNativeMessageName,
  EsphomeKnownNativePacket,
  EsphomeNativeError,
} from "health-codec/local/esphome/native";
import { esphomeEntityProfiles } from "./integrations/esphome/profiles.mjs";
export { esphomeEntityProfiles };
type Profiles = typeof esphomeEntityProfiles;
export type EsphomeEntityDomain = keyof Profiles;
export type EsphomeDataDomain = {
  [D in EsphomeEntityDomain]: Profiles[D]["state"] extends null ? never : D;
}[EsphomeEntityDomain];
export type EsphomeEntitySelector<
  D extends EsphomeEntityDomain = EsphomeEntityDomain,
> = D extends EsphomeEntityDomain
  ? {
      readonly domain: D;
      /** Native sub-device numeric ID. Omission selects native main device0;raw device_id absence is not filled in. */ readonly deviceId?: number;
    } & (
      | {
          /** Exact native discovery name,not a web slug. Ambiguity rejects. */ readonly name: string;
          readonly objectId?: never;
          readonly key?: never;
        }
      | (D extends "service"
          ? never
          : {
              /** Exact native object_id. No web-name/legacy translation. */ readonly objectId: string;
              readonly name?: never;
              readonly key?: never;
            })
      | {
          /** Unsigned native fixed32 entity key;zero valid. */ readonly key: number;
          readonly name?: never;
          readonly objectId?: never;
        }
    )
  : never;
export type EsphomeEntityBindings = Readonly<
  Record<string, EsphomeEntitySelector>
>;
type InfoName<D extends EsphomeEntityDomain> = Profiles[D]["info"];
type DataName<D extends EsphomeDataDomain> = Extract<
  Profiles[D]["state"],
  EsphomeNativeMessageName
>;
export type EsphomeMessageRecord<N extends EsphomeNativeMessageName> = Omit<
  EsphomeNativeRecord,
  "event"
> & { readonly event: Extract<EsphomeKnownNativePacket, { readonly name: N }> };
export type EsphomeEntityDescriptor<
  D extends EsphomeEntityDomain = EsphomeEntityDomain,
> = D extends EsphomeEntityDomain
  ? {
      readonly domain: D;
      /** Lookup identity applies protobuf numeric defaults only to keys/device IDs. Original native data stays wire-present. */ readonly key: number;
      readonly deviceId: number;
      readonly data: EsphomeNativeMessage<InfoName<D>>;
      readonly raw: EsphomeMessageRecord<InfoName<D>>;
    }
  : never;
export type EsphomeEntitySample<
  D extends EsphomeDataDomain = EsphomeDataDomain,
  K extends string = string,
> = D extends EsphomeDataDomain
  ? {
      readonly kind: Profiles[D]["kind"];
      readonly key: K;
      readonly domain: D;
      readonly data: EsphomeNativeMessage<DataName<D>>;
      readonly entity: EsphomeEntityDescriptor<D>;
      readonly raw: EsphomeMessageRecord<DataName<D>>;
      readonly retainedBytes: number;
    }
  : never;
export type EsphomeSelectedSample<B extends EsphomeEntityBindings> = {
  [K in keyof B & string]: B[K]["domain"] extends EsphomeDataDomain
    ? EsphomeEntitySample<B[K]["domain"], K>
    : never;
}[keyof B & string];
export type EsphomeDeviceReading<B extends EsphomeEntityBindings> =
  | EsphomeSelectedSample<B>
  | {
      readonly kind: "native";
      readonly raw: EsphomeNativeRecord;
      readonly retainedBytes: number;
    };
export interface EsphomeDeviceSnapshot<B extends EsphomeEntityBindings> {
  readonly kind: "cache-replay";
  readonly peer: EsphomeNativeConnection["peer"];
  /** Initial completed native catalog,including metadata-only buttons/services. No re-query or replay history. */ readonly catalog: readonly EsphomeEntityDescriptor[];
  readonly selected: {
    readonly [K in keyof B]: EsphomeEntityDescriptor<B[K]["domain"]>;
  };
  readonly entities: {
    readonly [K in keyof B]?: B[K]["domain"] extends EsphomeDataDomain
      ? EsphomeEntitySample<B[K]["domain"], K & string>
      : never;
  };
  readonly unobservedKeys: readonly (keyof B & string)[];
  readonly metadataOnlyKeys: readonly (keyof B & string)[];
  readonly events: readonly EsphomeSelectedSample<B>[];
  readonly retainedBytes: number;
}
export interface EsphomeSelectedOptions extends EsphomeNativeOptions {
  /** Selected owner defaultnull permits quiet event-driven devices;explicit deadlines still work. Partial-frame/startup/first-state/close bounds remain active. */ readonly readTimeoutMs?:
    number | null;
  /** Default10s from transport readiness to native ListEntitiesDoneResponse;max300s. */ readonly discoveryTimeoutMs?: number;
  /** Default10s per missing first selected state/event/chunk;max300s. */ readonly firstStateTimeoutMs?: number;
  /** Default512,max4096 initial catalog descriptors. */ readonly maxEntities?: number;
  /** Default4MiB,max64MiB expanded catalog/selected cache/startup records. */ readonly maxRetainedBytes?: number;
  /** Default4,max64 outstanding asynchronous native/common callbacks. Filter before credit;overflow closes acquisition. */ readonly maxPendingCallbacks?: number;
  /** Default1MiB,max64MiB pending callback retention budget. */ readonly maxPendingCallbackBytes?: number;
  /** Opt-in SubscribeLogsRequest,dump_config always false. Compiled firmware crash handlers can still log and clear saved ESP32 crash diagnostics. Raw binary logs remain binary;no archive. */ readonly includeLogs?: boolean;
  /** Default3 (INFO),0..7;requires includeLogs:true. */ readonly logLevel?: number;
  /** Defaultfalse;include non-entity native traffic in the common event stream. Full native observers remain explicit independent access. */ readonly includeNativeEvents?: boolean;
  /** Explicit node-global camera request. Stream mode renews the five-second firmware lease every two seconds;single mode has no renewal timer. Close stops renewal,not immediate physical output or other clients. No activation from mapping alone;latest chunk only,no image assembly. */ readonly camera?:
    | { readonly single: true; readonly stream?: false }
    | { readonly stream: true; readonly single?: false };
}
export interface EsphomeSelectedCallbacks<B extends EsphomeEntityBindings> {
  /** Before credit;cache updates remain independent. */ readonly filter?: (
    value: EsphomeDeviceReading<B>,
  ) => boolean;
  readonly push?: (value: EsphomeDeviceReading<B>) => unknown;
  readonly fail?: (error: EsphomeNativeError) => void;
  /** Records from the owned data cursor,including discovery/proxy/control data;startup Hello/DeviceInfo remain on session.peer. Async work is bounded. */ readonly onRecord?: (
    record: EsphomeNativeRecord,
    session: EsphomeNativeConnection,
  ) => unknown;
  /** Runs before onRecord callback credits. A false result cannot exhaust credits held by unrelated asynchronous observers. */ readonly onRecordFilter?: (
    record: EsphomeNativeRecord,
  ) => boolean;
}
type DataKeys<B extends EsphomeEntityBindings> = {
  [K in keyof B & string]: B[K]["domain"] extends EsphomeDataDomain ? K : never;
}[keyof B & string];
export interface EsphomeDeviceConnection<B extends EsphomeEntityBindings> {
  /** Full native send/peer/byte-port tools. This owner exclusively drives session.messages;use subscribe/onRecord for proxy data rather than a second cursor. */ readonly session: EsphomeNativeConnection;
  readonly entities: Readonly<B>;
  readonly source: EsphomeNativeRecord["source"];
  readonly closed: boolean;
  readonly closeResult: EsphomeNativeClose | undefined;
  snapshot(): EsphomeDeviceSnapshot<B>;
  entity<K extends DataKeys<B>>(
    key: K,
  ):
    | EsphomeEntitySample<Extract<B[K]["domain"], EsphomeDataDomain>, K>
    | undefined;
  /** Cache or first observed native state/event/chunk. Abort/deadline owns acquisition;no polling/default values are invented. */ current<
    K extends DataKeys<B>,
  >(
    key: K,
    request?: { readonly signal?: AbortSignal },
  ): Promise<
    EsphomeEntitySample<Extract<B[K]["domain"], EsphomeDataDomain>, K>
  >;
  /** Up to16 native subscribers;unsubscribe affects future delivery,not device feeds or host-owned in-flight work. Filter runs before callback credit. Subscribers are snapshotted per record;removals suppress pending delivery,new registrations begin next record. */ subscribe(
    callback: (
      record: EsphomeNativeRecord,
      session: EsphomeNativeConnection,
    ) => unknown,
    options?: { readonly filter?: (record: EsphomeNativeRecord) => boolean },
  ): () => boolean;
  close(): Promise<EsphomeNativeClose>;
  stats(): Readonly<{
    closed: boolean;
    discoveryComplete: boolean;
    catalogEntities: number;
    retainedBytes: number;
    pendingCallbacks: number;
    pendingCallbackBytes: number;
    firstStateWaiters: number;
    nativeSubscribers: number;
    readerDone: boolean;
    /** Completed stream lease renewals after the initial explicit request. */ cameraRenewals: number;
    /** Owned renewal timer is scheduled;not physical camera status. False during a renewal send and after close. */ cameraRenewalScheduled: boolean;
  }>;
}
export function connectEsphomeDevice<const B extends EsphomeEntityBindings>(
  bindings: B,
  options: EsphomeSelectedOptions,
  callbacks?: EsphomeSelectedCallbacks<B>,
): Promise<EsphomeDeviceConnection<B>>;
