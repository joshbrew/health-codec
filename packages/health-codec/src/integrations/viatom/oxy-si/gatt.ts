import { openCommandGattChannels } from "../../../transports/bluetooth/command-gatt.js";
import type { DeviceHandle } from "../../../transports/bluetooth/types.js";
import { ViatomError, viatomGatt } from "../types.js";
import { viatomBytes } from "../codec.js";
import type { ViatomSiLink } from "./types.js";
/** Both audited characteristic pairs are required;this is one native connection/lease,not two competing connections. */
export const viatomSiGatt = Object.freeze({
  classic: viatomGatt.oxy,
  automatic: viatomGatt.oxy2,
});
export function openViatomSiGatt(
  device: DeviceHandle | undefined,
  expectedDeviceId: string,
  signal: AbortSignal,
  fail: (error?: unknown) => void,
): ViatomSiLink {
  const link = openCommandGattChannels(
    {
      device,
      expectedDeviceId,
      Error: ViatomError,
      channels: [
        { id: "classic", protocol: viatomSiGatt.classic },
        { id: "automatic", protocol: viatomSiGatt.automatic },
      ],
    },
    signal,
    fail,
  );
  return {
    ...link,
    get closed() {
      return link.closed;
    },
    subscribe(receive) {
      return link.subscribe((bytes, receivedTimeMs, channel) => {
        if (channel !== "classic" && channel !== "automatic") {
          fail(new ViatomError("ownership"));
          return;
        }
        receive(bytes, receivedTimeMs, channel);
      });
    },
    // The only selected requests are8/9 bytes and therefore fit the reviewed20-byte bridge write bound.
    async write(input) {
      const bytes = viatomBytes(input, 8, 20);
      if (bytes.length !== 8 + (bytes[5] | (bytes[6] << 8)))
        throw new ViatomError("format");
      const channel =
        bytes[0] === 170 && bytes[1] === 29
          ? "classic"
          : bytes[0] === 165 && bytes[1] === 16
            ? "automatic"
            : undefined;
      if (!channel) throw new ViatomError("unsupported");
      await link.writeChannel(channel, bytes);
    },
  };
}
