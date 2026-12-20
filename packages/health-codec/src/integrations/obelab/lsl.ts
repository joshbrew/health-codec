import { nirsDevice, validateNirsConfig } from "../nirs/lsl.js";
import type {
  NirsChannel,
  NirsConfig,
  NirsDeviceOptions,
  NirsLslConnection,
} from "../nirs/lsl.js";
import { nirsitLiteChannel } from "./topology.js";
import type {
  NirsitModel,
  NirsitLiteChannelId,
  NirsitLiteChannelReference,
} from "./topology.js";
export interface NirsitChannel extends NirsChannel {
  /** Optional explicit Lite reference-channel mapping;never inferred from key/ordinal/name. Requires a Lite model. 18/21 refuse automatic mapping. */
  readonly physicalChannel?: NirsitLiteChannelId;
}
export interface NirsitConfig extends Omit<NirsConfig, "vendor" | "channels"> {
  /** Host-declared provenance only;not a hardware/firmware handshake. */
  readonly model: NirsitModel;
  readonly channels: readonly NirsitChannel[];
}
export type NirsitMappedChannel<C extends NirsitChannel> = C & {
  /** Present only for an explicitly mapped physicalChannel. Carries original reference uncertainty/availability. */
  readonly nirsit?: NirsitLiteChannelReference;
};
export type NirsitMappedConfig<C extends NirsitConfig = NirsitConfig> = Omit<
  C,
  "channels" | "vendor"
> & {
  readonly vendor: "OBELAB";
  readonly channels: readonly NirsitMappedChannel<C["channels"][number]>[];
};
/** Snapshot an exact observed UID/channel/unit declaration and optional Lite reference mapping.
 * No wavelengths,rates,physical units,channel order,probe coordinates,hemoglobin conversion or vendor controls are inferred.
 */
export function nirsitConfig<const C extends NirsitConfig>(
  input: C,
): Readonly<NirsitMappedConfig<C>> {
  // The shared validator owns channel/probe bounds and the independent immutable snapshot.
  const source = validateNirsConfig(input);
  if (
    !["nirsit", "nirsit-lite-adult", "nirsit-lite-kids"].includes(source.model)
  )
    throw new TypeError("Invalid NIRSIT model declaration");
  const channels = source.channels.map((ch) => {
    if (Object.hasOwn(ch, "nirsit"))
      throw new TypeError("Reserved NIRSIT reference field");
    if (ch.physicalChannel === undefined) return ch;
    if (source.model === "nirsit")
      throw new TypeError("Lite reference cannot identify NIRSIT channels");
    const ref = nirsitLiteChannel(source.model, ch.physicalChannel),
      sourceId = "S" + ref.sourceIndex,
      detectorId = "D" + ref.detectorIndex;
    if (
      ref.availability !== "documented" ||
      (ch.sourceId !== undefined && ch.sourceId !== sourceId) ||
      (ch.detectorId !== undefined && ch.detectorId !== detectorId)
    )
      throw new TypeError(
        "Conflicting or unavailable NIRSIT reference channel",
      );
    return { ...ch, sourceId, detectorId, nirsit: ref };
  });
  return validateNirsConfig({
    ...source,
    vendor: "OBELAB" as const,
    channels,
  }) as Readonly<NirsitMappedConfig<C>>;
}
/** Observed host-published LSL/common NIRS profile. Requires explicit UID/units/quantities;does not start vendor software or decode proprietary BLE/serial.
 * getNirs/stream('nirs') preserve native precision/timestamps;raw retains all channels,XML,status and capacity/loss metadata.
 * .api.connection() retains the concrete caller-supplied connection type and its native tools.
 */
export function nirsitDevice<
  const C extends NirsitConfig,
  Input,
  Connection extends NirsLslConnection,
>(config: C, options: NirsDeviceOptions<Input, Connection>) {
  return nirsDevice(nirsitConfig(config), options);
}
