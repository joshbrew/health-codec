import {
  mentalabPacketDevice,
  validateMentalabWireSelection,
} from "./device.js";
import { mentalabNativeConfig } from "./native-config.js";
import { connectMentalabNative } from "./native.js";
import { mwObject } from "./codec.js";
import { MentalabWireError, type MentalabWireSelection } from "./types.js";
import type { MentalabControl, MentalabNativeOptions } from "./native-types.js";

/** Familiar selected getters with an owned selected GATT/USB/host stream.
 * Start performs only stream setup;native setting/memory/reset tools exist only for literal host grants at .api.connection().
 */
export function mentalabNativeDevice<
  const S extends MentalabWireSelection,
  const G extends readonly MentalabControl[] = readonly [],
>(selection: S, input: Omit<MentalabNativeOptions<G>, "signal">) {
  const raw = mwObject(input);
  if ("signal" in raw) throw new MentalabWireError("input");
  const c = mentalabNativeConfig(input),
    s = validateMentalabWireSelection(selection);
  const pinned = {
    ...c.wire,
    source: c.source,
    transport: c.transport,
    controls: c.controls as unknown as G,
    ...c.limits,
    commandTimeNs: c.commandTimeNs,
    ...(c.expectedInfo ? { expectedInfo: c.expectedInfo } : {}),
  };
  return mentalabPacketDevice(
    s,
    (signal) => connectMentalabNative({ ...pinned, signal }),
    "mentalab:wire:" + c.acquisition,
    c.acquisition === "bluetooth"
      ? "bluetooth"
      : c.acquisition === "usb"
        ? "serial"
        : "native",
  );
}
