import { createSource } from "../../core/index.js";
import { ViatomError, type ViatomOptions } from "./types.js";
import { viatomBound } from "./codec.js";
import { snapshotViatomAccess } from "./auth.js";
import { snapshotViatomBinaryIdentity } from "./binary-identity.js";
/** One selected A5 demand binding policy;product tables/profile restrictions remain in their own folders. */
export function snapshotViatomA5Binding(
  input: Omit<
    ViatomOptions,
    "family" | "expectedSerial" | "expectedInfo" | "hid" | "waveform"
  > & {
    readonly expectedInfoPayload: Uint8Array;
  },
) {
  if (
    !input ||
    ["family", "expectedSerial", "expectedInfo", "hid", "waveform"].some((k) =>
      Object.hasOwn(input, k),
    ) ||
    typeof input.expectedDeviceId !== "string" ||
    !input.expectedDeviceId ||
    input.expectedDeviceId.length > 256 ||
    [input.device, input.openLink].filter(Boolean).length !== 1 ||
    (input.openLink !== undefined && typeof input.openLink !== "function")
  )
    throw new ViatomError("input");
  const expectedInfoPayload = snapshotViatomBinaryIdentity(
    input.expectedInfoPayload,
    "oxy2",
  );
  if (!expectedInfoPayload) throw new ViatomError("input");
  viatomBound(input.timeoutMs ?? 5000, 1, 300000);
  viatomBound(input.closeTimeoutMs ?? 2000, 1, 30000);
  viatomBound(input.maxPayloadBytes ?? 8192, 38, 65535);
  viatomBound(input.writePauseMs ?? 0, 0, 1000);
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedInfoPayload,
    fileAccess: snapshotViatomAccess(input.fileAccess),
  };
}
