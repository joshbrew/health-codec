import type {
  ViatomS3Options,
  ViatomS3Frame,
  ViatomS3Info,
  ViatomS3Metadata,
  ViatomS3Reading,
  ViatomS3Connection,
  ViatomS3Streams,
} from "../oxy-s3/types.js";
import type { viatomGatt } from "../types.js";
import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
/** Internal per-connection composition hooks. Plaintext paths omit these and keep synchronous packet admission. */
export interface ViatomAutomaticHooks<
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
> {
  readonly encode?: (
    command: number,
    sequence: number,
    body: Uint8Array,
  ) => Uint8Array | Promise<Uint8Array>;
  readonly transformFrame?: (
    frame: ViatomAutomaticFrame<F>,
  ) => ViatomAutomaticFrame<F> | Promise<ViatomAutomaticFrame<F>>;
  readonly maxPendingFrames?: number;
  readonly maxPendingBytes?: number;
  readonly sensitiveCommands?: readonly number[];
  readonly dispose?: () => Promise<boolean>;
  readonly initialize?: (
    exchange: (
      command: number,
      body?: Uint8Array,
      sequence?: number,
    ) => Promise<ViatomAutomaticFrame<F>>,
    pin: (frame: ViatomAutomaticFrame<F>) => unknown,
    context: {
      readonly signal: AbortSignal;
      bounded<T>(fn: () => Promise<T>, ms?: number): Promise<T>;
      check(): void;
    },
  ) => Promise<void>;
}
/** Internal canonical automatic-feed policy;each device folder supplies its independently audited literals. */
export interface ViatomAutomaticPolicy<
  P extends string,
  N extends string,
  I extends number,
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
> {
  readonly profile: P;
  readonly model: N;
  readonly sdkModelId: I;
  readonly family: F;
  readonly gatt: typeof viatomGatt.oxy2;
  /** Audited protocol-specific composition hooks;omission retains the ordinary single-service E1/A5 workflow. */
  readonly infoCommand?: 29;
  readonly infoSequence?: 0;
  readonly openLink?: (
    input: ViatomAutomaticOptions<P, N>,
    signal: AbortSignal,
    fail: (error?: unknown) => void,
  ) => CommandGattLink | Promise<CommandGattLink>;
  readonly createDecoder?: (maxPayloadBytes?: number) => {
    readonly bufferedBytes: number;
    push(
      bytes: Uint8Array,
      channel?: string,
    ): readonly ViatomAutomaticFrame<F>[];
  };
  readonly encode?: (
    command: number,
    sequence: number,
    body: Uint8Array,
  ) => Uint8Array;
  readonly matches?: (
    frame: ViatomAutomaticFrame<F>,
    sequence: number,
    counter: "echo-request" | "preserve",
  ) => boolean;
  readonly validate?: (frame: ViatomAutomaticFrame<F>) => void;
}
export interface ViatomAutomaticOptions<
  P extends string,
  N extends string,
> extends Omit<ViatomS3Options, "profile" | "model"> {
  readonly profile: P;
  readonly model: N;
}
export type ViatomAutomaticFrame<
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
> = Omit<ViatomS3Frame, "family"> & { readonly family: F } & (F extends "oxy-si"
    ? {
        readonly transportChannel: "classic" | "automatic";
        readonly commandAssociation:
          "sole-classic-info-request" | "native-command";
      }
    : unknown);
export interface ViatomAutomaticInfo<
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
> extends Omit<ViatomS3Info, "family" | "headerProfile"> {
  readonly family: F;
  readonly headerProfile: `${F}-info38-sdk139`;
}
export interface ViatomAutomaticReading<
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
> extends Omit<ViatomS3Reading, "kind" | "frame"> {
  readonly kind: F;
  readonly frame: ViatomAutomaticFrame<F>;
}
export interface ViatomAutomaticMetadata<
  P extends string,
  N extends string,
  I extends number,
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
> extends Omit<
  ViatomS3Metadata,
  "family" | "profile" | "model" | "sdkModelId" | "info" | "infoResponse"
> {
  readonly family: F;
  readonly profile: P;
  readonly model: N;
  readonly sdkModelId: I;
  readonly info: ViatomAutomaticInfo<F>;
  readonly infoResponse: ViatomAutomaticFrame<F>;
}
export interface ViatomAutomaticConnection<
  P extends string,
  N extends string,
  I extends number,
  F extends "oxy-s3" | "oxy-s2" | "oxy-si" | "oxy2",
> extends Omit<
  ViatomS3Connection,
  "metadata" | "getInfo" | "read" | "setStreaming"
> {
  /** Cached checked identity and literal model/profile/SDK ID;does not acquire sensor data. */
  metadata(): ViatomAutomaticMetadata<P, N, I, F>;
  /** Selected INFO refresh (E1 for ordinary A5,classic1D for Si) with stable identity pins;complete typed body and original frame retained. */
  getInfo(): Promise<{
    readonly data: ViatomAutomaticInfo<F>;
    readonly frame: ViatomAutomaticFrame<F>;
  }>;
  /** Command10/full four-feed mask and status1 ACK. Copies all booleans before async work;does not attest future samples or physical stop. */
  setStreaming(streams: ViatomS3Streams): Promise<{
    readonly mask: number;
    readonly streams: ViatomS3Streams;
    readonly frame: ViatomAutomaticFrame<F>;
  }>;
  /** One nonblocking FIFO reading or null;full raw frame/status/counter/receipt clock and retained-row indexes survive. No polling/replay. */
  read(): Promise<ViatomAutomaticReading<F> | null>;
}
