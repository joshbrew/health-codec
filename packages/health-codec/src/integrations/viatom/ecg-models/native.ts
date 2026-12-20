import { createSource } from "../../../core/index.js";
import { ViatomError } from "../types.js";
import { createViatomEcg } from "../ecg/client.js";
import { snapshotMonitorPolicy } from "../ecg/monitor-policy.js";
import { viatomEcgModelProfiles } from "./profiles.js";
import type {
  ViatomEcgModel,
  ViatomEcgModelOptions,
  ViatomEcgModelConnection,
} from "./types.js";
/** Shared product policy only. Commands,CRC/GATT,INFO pinning,file transfer and owned lifecycle stay in the canonical ECG engine. */
export function snapshotEcgModel<N extends ViatomEcgModel>(
  input: ViatomEcgModelOptions<N>,
): ViatomEcgModelOptions<N> {
  if (
    !input ||
    input.profile !== "ecg-models-sdk139-readonly" ||
    !Object.hasOwn(viatomEcgModelProfiles, input.model) ||
    typeof input.expectedSerial !== "string" ||
    !/^[\x20-\x7e]{1,18}$/.test(input.expectedSerial) ||
    typeof input.expectedBranch !== "string" ||
    !/^[\x20-\x7e]{8}$/.test(input.expectedBranch) ||
    !Array.isArray(input.expectedFirmware) ||
    input.expectedFirmware.length !== 4 ||
    [...input.expectedFirmware].some(
      (v) => !Number.isInteger(v) || v < 0 || v > 255,
    ) ||
    ["family", "expectedInfo", "expectedInfoPayload", "fileAccess", "hid"].some(
      (k) => Object.hasOwn(input, k),
    )
  )
    throw new ViatomError("input");
  const family = viatomEcgModelProfiles[input.model].family,
    monitor = family === "er3" || family === "lepod";
  if (monitor ? input.calibration !== undefined : input.decode !== undefined)
    throw new ViatomError("input");
  return {
    ...input,
    source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
    expectedFirmware: [...input.expectedFirmware],
    ...(monitor ? { decode: snapshotMonitorPolicy(family, input.decode) } : {}),
  } as ViatomEcgModelOptions<N>;
}
/** INFO-only startup with exact serial/branch/firmware pins;read() polls once. No SDK install,clock write,background polling,measurement control or fallback. */
export function createViatomEcgModel<const N extends ViatomEcgModel>(
  input: ViatomEcgModelOptions<N> & { readonly model: N },
): ViatomEcgModelConnection<N> {
  const o = snapshotEcgModel<N>(input),
    p = viatomEcgModelProfiles[o.model];
  const c = createViatomEcg({ ...o, family: p.family } as Parameters<
    typeof createViatomEcg
  >[0]);
  return Object.freeze({
    ...c,
    get closed() {
      return c.closed;
    },
    metadata() {
      return {
        ...c.metadata(),
        profile: o.profile,
        model: o.model,
        sdkModelId: p.sdkModelId,
        identity: "selected-link-and-pinned-native-info" as const,
      };
    },
  }) as unknown as ViatomEcgModelConnection<N>;
}
