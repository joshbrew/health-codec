import type {
  IntellivueActiveOptions,
  IntellivueActiveSession,
  IntellivueMapping,
  IntellivueRoutes,
  IntellivueReading,
  IntellivueSessionMetadata,
} from "health-codec/clinical/intellivue";
import type { PullDeviceDefinition } from "health-codec/api/local";
import type {
  SelectedUdpDuplexOptions,
  SelectedUdpReceiver,
} from "./transports/network/udp.js";
export type IntellivueUdpOptions = Omit<
  IntellivueActiveOptions,
  "openDatagrams" | "peer" | "signal"
> & {
  readonly udp: Omit<SelectedUdpDuplexOptions, "signal" | "multicast">;
};
/** Active source-owned read-only monitor session. Startup cannot replace the host's peer,owner,clock,negotiation or polling selections. */
export declare function intellivueUdpDevice<
  const Mapping extends IntellivueMapping,
>(
  mapping: Mapping,
  options: IntellivueUdpOptions,
): PullDeviceDefinition<
  Record<string, never>,
  IntellivueActiveSession,
  IntellivueReading | IntellivueSessionMetadata,
  IntellivueRoutes<Mapping, IntellivueActiveSession>
> & {
  readonly api: {
    /** Diagnostics only;native reads/writes stay in the active session owner. */
    udp(): Readonly<{
      closed: boolean;
      address: undefined | Readonly<{ address: string; port: number }>;
      stats: Readonly<ReturnType<SelectedUdpReceiver["stats"]>>;
    }>;
  };
};
