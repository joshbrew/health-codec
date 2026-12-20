import { ViatomError, viatomGatt } from "../types.js";
import { viatomBound } from "../codec.js";
import {
  createClassicCheckme,
  snapshotCheckmeClassic,
} from "../checkme/classic.js";
import {
  openViatomPulsebitIndex,
  openViatomPulsebitRecording,
  snapshotPulsebitRecordingOptions,
} from "./recording.js";
import { viatomPulsebitModels, type ViatomPulsebitModel } from "./types.js";
import type {
  ViatomPulsebitNativeOptions,
  ViatomPulsebitNativeConnection,
  ViatomPulsebitNativeMetadata,
  ViatomPulsebitInfo,
  ViatomPulsebitListOptions,
} from "./native-types.js";
export const viatomPulsebitGatt = viatomGatt.oxy;
export function snapshotPulsebitNative<N extends ViatomPulsebitModel>(
  input: ViatomPulsebitNativeOptions<N>,
): ViatomPulsebitNativeOptions<N> {
  if (
    !input ||
    typeof input.model !== "string" ||
    !Object.hasOwn(viatomPulsebitModels, input.model) ||
    ["family", "fileAccess", "hid", "expectedInfoPayload"].some((k) =>
      Object.hasOwn(input, k),
    )
  )
    throw new ViatomError("input");
  return {
    ...input,
    ...snapshotCheckmeClassic(input, "pulsebit-classic-sdk139"),
  };
}
export function pulsebitNativeMetadata<N extends ViatomPulsebitModel>(
  model: N,
  metadata: ReturnType<
    ReturnType<typeof createClassicCheckme>["tools"]["metadata"]
  >,
): ViatomPulsebitNativeMetadata<N> {
  return {
    ...metadata,
    profile: "pulsebit-classic-sdk139",
    model,
    sdkModelId: viatomPulsebitModels[model].sdkModelId,
    info: metadata.info as ViatomPulsebitInfo,
    identity: "selected-link-and-pinned-native-info",
  };
}
/** One canonical classic command/file/lifetime engine;startup reads pinned INFO only. No SDK,automatic clock sync,live poll,user-prefix guessing,resume or background task. */
export function createViatomPulsebit<const N extends ViatomPulsebitModel>(
  input: ViatomPulsebitNativeOptions<N>,
): ViatomPulsebitNativeConnection<N> {
  const o = snapshotPulsebitNative(input),
    { tools } = createClassicCheckme(o);
  return Object.freeze({
    ...tools,
    get closed() {
      return tools.closed;
    },
    metadata: () => pulsebitNativeMetadata(o.model, tools.metadata()),
    getInfo: async () => (await tools.getInfo()) as ViatomPulsebitInfo,
    async listFiles(input: ViatomPulsebitListOptions = {}) {
      const p = { ...input },
        maxRecords = viatomBound(p.maxRecords ?? 4096, 0, 100000),
        maxBytes = Math.min(
          viatomBound(p.maxBytes ?? 4194304, 0, 67108864),
          maxRecords * 17,
        );
      const file = await tools.readFile("1dlc.dat", { ...p, maxBytes }),
        reader = openViatomPulsebitIndex(file.bytes, {
          profile: "pulsebit-sdk139-index17",
          model: o.model,
          checksum: "preserve",
          maxRecords,
          maxBytes,
        });
      try {
        const files = [];
        for (;;) {
          const block = reader.readBlock(256);
          files.push(...block.records);
          if (block.done) break;
        }
        return { ...file, metadata: reader.metadata(), files };
      } finally {
        reader.close();
      }
    },
    async readRecording(
      name: string,
      input: Parameters<
        ViatomPulsebitNativeConnection<N>["readRecording"]
      >[1] = {},
    ) {
      const p = { ...input },
        recording = snapshotPulsebitRecordingOptions({
          ...p.recording,
          profile: "pulsebit-sdk139-ecg44",
          model: o.model,
          checksum: p.recording?.checksum ?? "preserve",
          maxBytes: p.recording?.maxBytes ?? p.maxBytes,
        }),
        max = recording.maxBytes;
      const file = await tools.readFile(name, {
          ...p,
          maxBytes: Math.min(p.maxBytes ?? max, max),
        }),
        reader = openViatomPulsebitRecording(file.bytes, recording);
      try {
        return { ...file, metadata: reader.metadata() };
      } finally {
        reader.close();
      }
    },
  });
}
