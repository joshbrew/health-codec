import {
  prepareViatomFileAcquisition,
  type ViatomNativeFileAcquisition,
  type ViatomFileAcquisitionInput,
} from "../file-acquisition.js";
import { snapshotLpBp2w, createViatomLpBp2w } from "./native.js";
import type {
  ViatomLpBp2wNativeOptions,
  ViatomLpBp2wMetadata,
} from "./types.js";
export interface ViatomLpBp2wAcquisition extends ViatomNativeFileAcquisition<
  ViatomLpBp2wMetadata,
  "lpbp2w"
> {}
export type ViatomLpBp2wInput = ViatomFileAcquisitionInput<
  Omit<ViatomLpBp2wNativeOptions, "source" | "signal">,
  "lpbp2w"
>;
export function lpBp2wAcquisition(input: ViatomLpBp2wInput, maxBytes: number) {
  return prepareViatomFileAcquisition<
    Omit<ViatomLpBp2wNativeOptions, "source" | "signal">,
    "lpbp2w",
    ViatomLpBp2wMetadata
  >(
    input,
    maxBytes,
    (native, source) => snapshotLpBp2w({ ...native, source }),
    (native, source, signal) =>
      createViatomLpBp2w({ ...native, source, signal }),
  );
}
