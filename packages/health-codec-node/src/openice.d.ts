import type {
  OpenIceReaders,
  OpenIceMetricReaders,
  OpenIceConnection,
  OpenIceSelection,
  OpenIceDefinition,
  OpenIceBatch,
  OpenIceReadRequest,
} from "health-codec/clinical/openice";
export interface OpenIceNodeOptions<
  R extends OpenIceReaders = OpenIceReaders,
> extends OpenIceSelection<R> {
  /** Absolute executable of an explicit existing Python>=3.11 with rticonnextdds-connector==1.2.4. Never searched/downloaded. */ readonly pythonPath: string;
  /** Initialization/per-read deadline:35000ms default,maximum120000. Must exceed waitMs. */ readonly timeoutMs?: number;
  /** Framed binary reply ceiling:default8MiB,maximum16MiB,plus1MiB JSON metadata. Native DDS cache bounds are independent. */ readonly maxReadBytes?: number;
  readonly signal?: AbortSignal;
}
export interface OpenIceNodeConnection<
  R extends OpenIceReaders = OpenIceReaders,
> extends OpenIceConnection<R> {
  /** One native wait and bounded reply for all configured readers. Reader groups/clocks remain separate;not a synchronized acquisition. Explicitly drains each selected cache. */
  takeAll(
    request?: OpenIceReadRequest,
  ): Promise<{ readonly [K in keyof R]: OpenIceBatch<R[K]["topic"]> }>;
  readonly selection: OpenIceSelection<R>;
  readonly backend: {
    readonly kind: "rti-connector-python";
    readonly version: "1.2.4";
    readonly nativeVersion: string;
  };
}
export declare const openIceRequirements: Readonly<{
  runtime: "Python >=3.11";
  backend: "rticonnextdds-connector";
  version: "1.2.4";
  install: string;
  upstreamStatus: string;
  implicitDownloads: false;
  browserNative: false;
}>;
/** Owns an isolated,hidden Python DDS process and restrictive temporary reader config. No automatic installation. */
export declare function connectOpenIce<const R extends OpenIceReaders>(
  options: OpenIceNodeOptions<R>,
): Promise<OpenIceNodeConnection<R>>;
export declare function openIceDevice<
  const R extends OpenIceMetricReaders,
>(options: {
  readonly readers: R;
}): OpenIceDefinition<
  Omit<OpenIceNodeOptions<R>, "readers">,
  R,
  OpenIceNodeConnection<R>
>;
