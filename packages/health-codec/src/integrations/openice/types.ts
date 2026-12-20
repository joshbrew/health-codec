import type { HealthMetric } from "../../api/types.js";
import type {
  OpenIceTopic,
  OpenIceTopicTypes,
  OpenIceTopicKeys,
} from "./model.js";
export * from "./model.js";
export class OpenIceError extends Error {
  constructor(
    readonly code:
      | "input"
      | "schema"
      | "bounds"
      | "busy"
      | "closed"
      | "aborted"
      | "timeout"
      | "backend"
      | "backend-missing"
      | "backend-version"
      | "io",
  ) {
    super(`OpenICE ${code}`);
    this.name = "OpenIceError";
  }
}
/** Each declared reader has its own DDS cache/content filter. Getters cannot drain another metric's reader. */
export interface OpenIceReader<T extends OpenIceTopic = OpenIceTopic> {
  readonly topic: T;
  /** Explicit native nomenclature identifiers; only Numeric/SampleArray. No physiological/unit inference. */ readonly metricIds?: readonly string[];
  readonly instanceIds?: readonly number[];
  readonly unitIds?: readonly string[];
  /** Default best-effort accepts both best-effort and reliable writers. */ readonly reliability?:
    "best-effort" | "reliable";
  /** Default volatile;select transient-local explicitly for historical state/late joiners and compatible writers. */ readonly durability?:
    "volatile" | "transient-local";
}
export type OpenIceReaders = Readonly<Record<string, OpenIceReader>>;
export type OpenIceMetricReaders = Partial<
  Readonly<Record<HealthMetric, OpenIceReader>>
>;
export interface OpenIceSelection<R extends OpenIceReaders = OpenIceReaders> {
  /** Explicit DDS domain 0..232. */ readonly domainId: number;
  /** Explicit literal partitions;empty string selects DDS's default partition. Wildcards are not accepted. */ readonly partitions: readonly string[];
  /** Latin-1 native UDI,1..64 characters. This identifier is a filter,not authenticated identity. */ readonly uniqueDeviceIdentifier: string;
  /** Required only when a Patient reader is declared. No MRN/UDI association is inferred. */ readonly patientMrn?: string;
  readonly readers: R;
  /** Default idl:explicit @final Time_t. published-xml:the separately audited OpenICE web-integration XML's nested/default Time_t. Not auto-detected. */ readonly wireProfile?:
    "idl" | "published-xml";
  /** Explicit IPv4 peers/interfaces;default loopback only. Multicast and shared memory are disabled. */ readonly peers?: readonly string[];
  readonly interfaces?: readonly string[];
  /** KEEP_ALL cache samples per reader:default64,max256. Resource exhaustion may reject DDS samples;not lossless acquisition. */ readonly maxCacheSamples?: number;
  /** Distinct DDS keyed instances per reader:default16,max64. */ readonly maxInstances?: number;
}
export interface OpenIceReadRequest {
  /** 0:take currently available samples;positive:wait for this reader up to30000ms. Wait expiry returns an empty batch. */ readonly waitMs?: number;
  readonly signal?: AbortSignal;
}
export interface OpenIceSampleIdentity {
  readonly writer_guid: readonly number[];
  readonly sequence_number: bigint;
}
export interface OpenIceSampleInfo {
  readonly valid_data: boolean;
  readonly source_timestamp: bigint;
  readonly reception_timestamp: bigint;
  readonly sample_identity: OpenIceSampleIdentity | null;
  readonly related_sample_identity: OpenIceSampleIdentity | null;
  readonly instance_state:
    "ALIVE" | "NOT_ALIVE_DISPOSED" | "NOT_ALIVE_NO_WRITERS";
  readonly view_state: "NEW" | "NOT_NEW";
  readonly sample_state: "READ" | "NOT_READ";
}
export type OpenIceSample<T extends OpenIceTopic = OpenIceTopic> =
  T extends OpenIceTopic
    ? | {
          readonly topic: T;
          readonly info: OpenIceSampleInfo & { readonly valid_data: true };
          readonly data: OpenIceTopicTypes[T];
          readonly keys: null;
        }
      | {
          readonly topic: T;
          readonly info: OpenIceSampleInfo & { readonly valid_data: false };
          readonly data: null;
          readonly keys: OpenIceTopicKeys[T] | null;
        }
    : never;
export interface OpenIceBatch<T extends OpenIceTopic = OpenIceTopic> {
  readonly reader: string;
  readonly topic: T;
  readonly samples: readonly OpenIceSample<T>[];
}
export interface OpenIceConnection<R extends OpenIceReaders = OpenIceReaders> {
  readonly readers: R;
  readonly closed: boolean;
  /** Native snapshot,not serialized CDR bytes. One pending operation;no polling/prefetch. */
  take<K extends keyof R & string>(
    reader: K,
    request?: OpenIceReadRequest,
  ): Promise<OpenIceBatch<R[K]["topic"]>>;
  matchedPublications<K extends keyof R & string>(
    reader: K,
  ): Promise<readonly { readonly name: string | null }[]>;
  /** Closes this connection and its owned backend,including an outstanding wait. */ close(): Promise<void>;
}
