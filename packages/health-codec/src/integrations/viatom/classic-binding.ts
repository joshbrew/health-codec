import { createSource } from "../../core/index.js";
import {
  ViatomError,
  type ViatomOptions,
  type ViatomClassicIdentity,
} from "./types.js";
import { viatomBound } from "./codec.js";
import { snapshotViatomIdentity } from "./identity.js";
/** Internal selected classic binding contract shared by model and explicitly selected radio facades. */
export interface ViatomClassicBindingOptions extends Omit<
  ViatomOptions,
  | "family"
  | "expectedSerial"
  | "expectedInfo"
  | "hid"
  | "fileAccess"
  | "expectedInfoPayload"
> {
  readonly expectedInfo: ViatomClassicIdentity;
}
export function snapshotViatomClassicBinding(
  input: ViatomClassicBindingOptions,
): ViatomClassicBindingOptions {
  if (
    !input ||
    [
      "family",
      "expectedSerial",
      "hid",
      "fileAccess",
      "expectedInfoPayload",
    ].some((k) => Object.hasOwn(input, k)) ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function") ||
    (input.waveform !== undefined && typeof input.waveform !== "boolean")
  )
    throw new ViatomError("input");
  const expectedInfo = snapshotViatomIdentity(input.expectedInfo, "oxy");
  if (!expectedInfo) throw new ViatomError("input");
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.maxPayloadBytes ?? 8192, 1, 65535);
  viatomBound(input.writePauseMs ?? 20, 0, 1000);
  return {
    ...input,
    expectedInfo,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
  };
}
