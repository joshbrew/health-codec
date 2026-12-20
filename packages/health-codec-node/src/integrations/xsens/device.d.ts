import type {
  MvnOptions,
  MvnMetric,
  mvnMetrics,
  mvnDevice,
} from "health-codec/local/xsens";
import type {
  SelectedUdpOptions,
  SelectedUdpReceiver,
} from "../../transports/network/udp.js";
export interface MvnUdpOptions extends Omit<
  MvnOptions,
  "openDatagrams" | "signal"
> {
  readonly udp: Omit<SelectedUdpOptions, "signal">;
}
export type MvnUdpDeviceDefinition<M extends readonly MvnMetric[]> = Omit<
  ReturnType<typeof mvnDevice<M>>,
  "api"
> & {
  readonly api: ReturnType<typeof mvnDevice<M>>["api"] & {
    udp(): SelectedUdpReceiver;
  };
};
/** Minimal selected UDP setup. Concrete hints retain exactly the supplied metrics and the full native packet union. */
export function mvnUdpDevice<
  const M extends readonly MvnMetric[] = typeof mvnMetrics,
>(options: MvnUdpOptions & { readonly metrics?: M }): MvnUdpDeviceDefinition<M>;
