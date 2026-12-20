import {
  prepareViatomFileAcquisition,
  type ViatomNativeFileAcquisition,
  type ViatomFileAcquisitionInput,
} from "../file-acquisition.js";
import { snapshotBp3, createViatomBp3 } from "./native.js";
import type { ViatomBp3NativeOptions, ViatomBp3Metadata } from "./types.js";
export interface ViatomBp3Acquisition extends ViatomNativeFileAcquisition<
  ViatomBp3Metadata,
  "bp3"
> {}
export type ViatomBp3Input = ViatomFileAcquisitionInput<
  Omit<ViatomBp3NativeOptions, "source" | "signal">,
  "bp3"
>;
export function bp3Acquisition(input: ViatomBp3Input, maxBytes: number) {
  return prepareViatomFileAcquisition<
    Omit<ViatomBp3NativeOptions, "source" | "signal">,
    "bp3",
    ViatomBp3Metadata
  >(
    input,
    maxBytes,
    (native, source) => snapshotBp3({ ...native, source }),
    (native, source, signal) => createViatomBp3({ ...native, source, signal }),
  );
}
