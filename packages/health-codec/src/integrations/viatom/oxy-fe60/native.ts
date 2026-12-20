import { openCommandGatt } from "../../../transports/bluetooth/command-gatt.js";
import { ViatomError } from "../types.js";
import { snapshotViatomClassicBinding } from "../classic-binding.js";
import { createViatom } from "../client.js";
import { viatomOxyModelProfiles } from "../oxy-models/profiles.js";
import type { ViatomOxyModel } from "../oxy-models/types.js";
import type { ViatomFe60Options, ViatomFe60Connection } from "./types.js";
/** Independently traced OxyDing/SDK transport type1 service. Selected explicitly; no fallback to14839, E8FB or NUS. */
export const viatomFe60Gatt = Object.freeze({
  service: "0000fe60-0000-1000-8000-00805f9b34fb",
  command: "0000fe61-0000-1000-8000-00805f9b34fb",
  response: "0000fe62-0000-1000-8000-00805f9b34fb",
  maxWriteBytes: 20,
  maxNotifyBytes: 65536,
} as const);
export function snapshotViatomFe60<M extends ViatomOxyModel>(
  input: ViatomFe60Options<M>,
): ViatomFe60Options<M> {
  if (
    !input ||
    input.profile !== "oxy-classic-fe60-sdk139" ||
    !Object.hasOwn(viatomOxyModelProfiles, input.model)
  )
    throw new ViatomError("input");
  return { ...input, ...snapshotViatomClassicBinding(input) };
}
/**
 * Open a selected classic FE60 session immediately; await `ready` before native data/files and always `close()` in finally.
 * Stable INFO pins precede demand reads/files. No automatic auth, clock or feed writes.
 * @param input Exactly one granted structural device or whole-session host openLink, exact profile/model and independently known stable INFO pins.
 * @returns Canonical classic native methods with concrete model/SDK ID/radio metadata. Raw PPG distinguishes samples from opaque short acknowledgements.
 */
export function createViatomFe60<const M extends ViatomOxyModel>(
  input: ViatomFe60Options<M>,
): ViatomFe60Connection<M> {
  const o = snapshotViatomFe60(input),
    c = createViatom({
      ...o,
      family: "oxy",
      expectedSerial: o.expectedInfo.SN,
      device: undefined,
      openLink:
        o.openLink ??
        ((signal, fail) =>
          openCommandGatt(
            {
              device: o.device,
              expectedDeviceId: o.expectedDeviceId,
              protocol: viatomFe60Gatt,
              Error: ViatomError,
            },
            signal,
            fail,
          )),
    });
  return Object.freeze<ViatomFe60Connection<M>>({
    ...c,
    get closed() {
      return c.closed;
    },
    metadata() {
      return {
        ...c.metadata(),
        profile: o.profile,
        model: o.model,
        sdkModelId: viatomOxyModelProfiles[o.model].sdkModelId,
        radio: "fe60",
        sdkTransportType: 1,
        gatt: viatomFe60Gatt,
        expectedInfo: { ...o.expectedInfo },
        identity: "selected-link-and-stable-native-info",
      };
    },
  });
}
