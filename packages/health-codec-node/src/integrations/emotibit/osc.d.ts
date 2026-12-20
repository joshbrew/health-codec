import type {
  EmotiBitSignalMetric,
  EmotiBitOscOptions,
  EmotiBitSignalTag,
  emotiBitOscDevice,
} from "health-codec/local/emotibit";
import type { EmotiBitUdpOptions, EmotiBitUdpReceiver } from "./udp.js";
export type EmotiBitOscUdpOptions = Omit<
  EmotiBitOscOptions,
  "signal" | "openDatagrams"
> & {
  /** Explicit selected relay sender/local UDP endpoint;no scan or device pairing. Idle native reads have no timeout unless specified;core demanded-read deadline remains. */
  readonly udp: Omit<EmotiBitUdpOptions, "signal">;
  /** Complete exact address→native tag map;replaces the20 audited defaults when supplied. */
  readonly patch?: Readonly<Record<string, EmotiBitSignalTag>>;
};
type Definition<M extends readonly EmotiBitSignalMetric[]> = ReturnType<
  typeof emotiBitOscDevice<M>
>;
export type EmotiBitOscUdpDeviceDefinition<
  M extends readonly EmotiBitSignalMetric[],
> = Omit<Definition<M>, "api"> & {
  readonly api: Definition<M>["api"] & {
    /** Last owned receiver for actual port/queue diagnostics. */ udp(): EmotiBitUdpReceiver;
  };
};
/** Few-line source-pinned passive OSC relay/common getter factory. Independent big-endian float codec;does not invent missing sensor clocks or headers. */
export function emotiBitOscUdpDevice<
  const M extends readonly EmotiBitSignalMetric[],
>(metrics: M, input: EmotiBitOscUdpOptions): EmotiBitOscUdpDeviceDefinition<M>;
