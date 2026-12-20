import { observedNirsConfig, observedNirsDevice } from "../nirs/observed.js";
import type {
  ObservedNirsConfig,
  ObservedNirsPublisher,
  ObservedNirsMappedConfig,
} from "../nirs/observed.js";
import type { NirsDeviceOptions, NirsLslConnection } from "../nirs/lsl.js";
const specification = {
  vendor: "Artinis",
  software: ["OxySoft", "Brite Connect"],
} as const;
/** Acquisition software family,not firmware/model attestation or automatic stream discovery. */
export type ArtinisSoftware = (typeof specification.software)[number];
/** Host-declared software/version and deeply readonly observed publisher fields.
 * No native channel meanings,units,rate,calibration or geometry are inferred. */
export interface ArtinisPublisher extends ObservedNirsPublisher<ArtinisSoftware> {}
export interface ArtinisConfig extends ObservedNirsConfig<ArtinisSoftware> {
  /** Optional exact publisher fence. Without it,explicit UID/channel/unit checks
   * remain. Re-observe/reconnect after changing acquisition mappings/processing. */
  readonly publisher?: ArtinisPublisher;
}
export type ArtinisMappedConfig<C extends ArtinisConfig = ArtinisConfig> =
  ObservedNirsMappedConfig<C, typeof specification>;
/** Bounded immutable semantics/publisher snapshot. Original XML is opaque;
 * zero,NaN/status and unselected raw channels are never repaired by label. */
export function artinisConfig<const C extends ArtinisConfig>(
  input: C,
): Readonly<ArtinisMappedConfig<C>> {
  return observedNirsConfig(input, specification);
}
/** Canonical OxySoft/Brite Connect observed-LSL factory. Preserves the concrete
 * native session type on .api.connection(),raw values/clocks and all channels.
 * Optional publisher mismatch closes owned setup before waveform reads;no app,
 * SDK,direct radio,firmware handshake or inferred physical channel order. */
export function artinisDevice<
  const C extends ArtinisConfig,
  Input,
  Connection extends NirsLslConnection,
>(config: C, options: NirsDeviceOptions<Input, Connection>) {
  return observedNirsDevice(config, options, specification);
}
