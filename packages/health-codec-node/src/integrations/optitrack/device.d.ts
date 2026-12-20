import type {
  NatNetOptions,
  NatNetChannels,
  NatNetMetric,
  natNetDevice,
} from "health-codec/local/optitrack";
import type {
  SelectedUdpOptions,
  SelectedUdpReceiver,
} from "../../transports/network/udp.js";
export interface NatNetUdpOptions extends Omit<
  NatNetOptions,
  "signal" | "openDatagrams"
> {
  readonly udp: Omit<SelectedUdpOptions, "signal">;
}
export type NatNetUdpDeviceDefinition<
  C extends NatNetChannels,
  M extends readonly NatNetMetric<C>[],
> = Omit<ReturnType<typeof natNetDevice<C, M>>, "api"> & {
  readonly api: ReturnType<typeof natNetDevice<C, M>>["api"] & {
    udp(): SelectedUdpReceiver;
  };
};
/** Configure the sender's exact bitstream profile separately. Literal channels/metrics retain native I/O hints and only their selected getters. */
export function natNetUdpDevice<
  const C extends NatNetChannels = {},
  const M extends readonly NatNetMetric<C>[] = readonly Exclude<
    NatNetMetric<C>,
    "profile"
  >[],
>(
  options: NatNetUdpOptions & { readonly channels?: C; readonly metrics?: M },
): NatNetUdpDeviceDefinition<C, M>;
