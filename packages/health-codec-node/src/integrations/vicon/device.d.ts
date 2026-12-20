import type {
  ViconOscOptions,
  ViconChannels,
  ViconMetric,
  viconOscDevice,
} from "health-codec/local/vicon";
import type {
  SelectedUdpOptions,
  SelectedUdpReceiver,
} from "../../transports/network/udp.js";
export interface ViconOscUdpOptions extends Omit<
  ViconOscOptions,
  "signal" | "openDatagrams"
> {
  readonly udp: Omit<SelectedUdpOptions, "signal">;
}
export type ViconOscUdpDeviceDefinition<
  C extends ViconChannels,
  M extends readonly ViconMetric<C>[],
> = Omit<ReturnType<typeof viconOscDevice<C, M>>, "api"> & {
  readonly api: ReturnType<typeof viconOscDevice<C, M>>["api"] & {
    udp(): SelectedUdpReceiver;
  };
};
/** Selected sensor bindings determine the exact common getter set and native packet hints. */
export function viconOscUdpDevice<
  const C extends ViconChannels = {},
  const M extends readonly ViconMetric<C>[] = readonly ViconMetric<C>[],
>(
  options: ViconOscUdpOptions & { readonly channels?: C; readonly metrics?: M },
): ViconOscUdpDeviceDefinition<C, M>;
