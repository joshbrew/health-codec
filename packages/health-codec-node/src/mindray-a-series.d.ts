import type {
  MindrayAseriesConnection,
  MindrayAseriesReading,
  MindrayAseriesObservationOptions,
  MindrayAseriesDefinition,
  MindrayAseriesObservationReport,
  MindrayAseriesAlertReport,
  MindrayAseriesEthernetCloseReport,
} from "health-codec/clinical/mindray-a-series";
import type {
  Hl7Connection,
  Hl7ReceivedMessage,
  Hl7Endpoint,
  Hl7LinkOptions,
  Hl7DuplexSocket,
} from "./hl7-v2.js";
/** Concrete native transport/socket types remain available without wrapper aliases or automatic ACK policy. */
export interface MindrayAseriesNodeConnection<
  C extends Hl7Connection = Hl7Connection,
> extends MindrayAseriesConnection<
  Hl7ReceivedMessage,
  MindrayAseriesObservationReport | MindrayAseriesAlertReport
> {
  readonly api: {
    readonly transport: C;
    readonly lastCloseResult:
      | MindrayAseriesEthernetCloseReport<Awaited<ReturnType<C["close"]>>>
      | undefined;
  };
  /** Source EOF is separate from explicit wrapper disconnection,allowing a checked terminal common reading. */
  readonly eof: boolean;
  read(
    signal?: AbortSignal,
  ): Promise<
    MindrayAseriesReading<
      Hl7ReceivedMessage,
      MindrayAseriesObservationReport | MindrayAseriesAlertReport
    >
  >;
  /** One bounded owned cleanup report. native preserves the exact transport receipt;forced covers cursor/read cleanup too. */
  close(): Promise<
    MindrayAseriesEthernetCloseReport<Awaited<ReturnType<C["close"]>>>
  >;
}
export interface MindrayAseriesNodeOptions extends Omit<
  Hl7LinkOptions,
  "parse" | "maxMessageBytes"
> {
  readonly codec: MindrayAseriesObservationOptions;
  readonly endpoint: Hl7Endpoint;
  readonly connectTimeoutMs?: number;
}
/** Existing configured TCP/verified TLS with bounded native reads/close. No discovery,automatic ACK,prefetch,retry,settings writes or optional SDK. */
export declare function connectMindrayAseries(
  options: MindrayAseriesNodeOptions,
): Promise<MindrayAseriesNodeConnection>;
/** Host supplies an already authorized connected socket;plaintext requires explicit security:'plain'. */
export declare function adoptMindrayAseriesSocket<S extends Hl7DuplexSocket>(
  socket: S,
  options: Omit<Hl7LinkOptions, "parse" | "maxMessageBytes"> & {
    readonly security: "plain" | "tls";
    readonly codec: MindrayAseriesObservationOptions;
  },
): MindrayAseriesNodeConnection<Hl7Connection<S>>;
/** Claim an existing bounded HL7 cursor once. Reuses its original message/byte identity.
 * Caller configures matching encoding/read budgets on the transport. lifecycle.closeTimeoutMs bounds the complete wrapper close,default2s,max30s. */
export declare function mindrayAseriesConnection<C extends Hl7Connection>(
  transport: C,
  codec: MindrayAseriesObservationOptions,
  lifecycle?: { readonly closeTimeoutMs?: number },
): MindrayAseriesNodeConnection<C>;
export declare function mindrayAseriesDevice(): MindrayAseriesDefinition<
  MindrayAseriesNodeOptions,
  MindrayAseriesNodeConnection
>;
