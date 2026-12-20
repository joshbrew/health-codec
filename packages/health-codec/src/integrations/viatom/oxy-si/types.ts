import type { CommandGattLink } from "../../../transports/bluetooth/command-gatt.js";
import type {
  ViatomAutomaticOptions,
  ViatomAutomaticConnection,
  ViatomAutomaticMetadata,
  ViatomAutomaticFrame,
  ViatomAutomaticInfo,
  ViatomAutomaticReading,
} from "../oxy-auto/types.js";
/** Exact SDK constants/IDs,not inferred device-reported identity. */
export const viatomSiProfiles = Object.freeze({
  "Si PO6": 120,
  "Si PO2": 130,
  "Si PO4": 174,
} as const);
export type ViatomSiModel = keyof typeof viatomSiProfiles;
export type ViatomSiChannel = "classic" | "automatic";
/** One owned host/device link. Classic INFO and automatic feed bytes must retain their original channel labels.
 * Writes are framed AA29 or A516;host providers may receive bounded fragments according to maxWriteBytes.
 * subscribe callbacks use(bytes,hostReceiptUtcMsOrUndefined,channel);channel is always required.
 */
export interface ViatomSiLink extends Omit<CommandGattLink, "subscribe"> {
  subscribe(
    receive: (
      bytes: Uint8Array,
      receivedTimeMs: number | undefined,
      channel: ViatomSiChannel,
    ) => void,
  ): Promise<void>;
}
export interface ViatomSiOptions<
  M extends ViatomSiModel = ViatomSiModel,
> extends Omit<
  ViatomAutomaticOptions<"oxy-si-sdk139-plaintext", M>,
  "openLink"
> {
  readonly openLink?: (
    signal: AbortSignal,
    fail: (error?: unknown) => void,
  ) => ViatomSiLink | Promise<ViatomSiLink>;
}
export interface ViatomSiConnection<
  M extends ViatomSiModel = ViatomSiModel,
> extends ViatomAutomaticConnection<
  "oxy-si-sdk139-plaintext",
  M,
  (typeof viatomSiProfiles)[M],
  "oxy-si"
> {}
export interface ViatomSiMetadata<
  M extends ViatomSiModel = ViatomSiModel,
> extends ViatomAutomaticMetadata<
  "oxy-si-sdk139-plaintext",
  M,
  (typeof viatomSiProfiles)[M],
  "oxy-si"
> {}
export interface ViatomSiInfo extends ViatomAutomaticInfo<"oxy-si"> {}
export interface ViatomSiReading extends ViatomAutomaticReading<"oxy-si"> {}
export type ViatomSiFrame = ViatomAutomaticFrame<"oxy-si">;
export interface ViatomSiDecoder {
  readonly bufferedBytes: number;
  readonly bufferedByChannel: Readonly<Record<ViatomSiChannel, number>>;
  reset(): void;
  /** Required provenance tag;bytes from different characteristics are never concatenated. */
  push(bytes: Uint8Array, channel: ViatomSiChannel): readonly ViatomSiFrame[];
}
