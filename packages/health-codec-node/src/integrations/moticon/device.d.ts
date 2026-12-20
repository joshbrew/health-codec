import type {
  MoticonMapping,
  MoticonUdpOptions,
  moticonUdpDevice,
} from "health-codec/local/moticon";
import type {
  SelectedUdpOptions,
  SelectedUdpReceiver,
} from "../../transports/network/udp.js";
export interface MoticonNodeOptions extends Omit<
  MoticonUdpOptions,
  "signal" | "openDatagrams"
> {
  readonly udp: Omit<SelectedUdpOptions, "signal">;
}
export type MoticonNodeDefinition<M extends MoticonMapping> = Omit<
  ReturnType<typeof moticonUdpDevice<M>>,
  "api"
> & {
  readonly api: ReturnType<typeof moticonUdpDevice<M>>["api"] & {
    udp(): SelectedUdpReceiver;
  };
};
/** Selected pressure/force/motion offerings infer common getters. Full passive feed/socket diagnostics are on .api. */
export function moticonUdpDeviceNode<const M extends MoticonMapping>(
  mapping: M,
  options: MoticonNodeOptions,
): MoticonNodeDefinition<M>;
