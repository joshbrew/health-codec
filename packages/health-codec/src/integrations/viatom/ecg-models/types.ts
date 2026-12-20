import type {
  ViatomEcgOptions,
  ViatomEcgConnection,
  ViatomEcgMetadata,
} from "../ecg/types.js";
import type { viatomEcgModelProfiles } from "./profiles.js";
export type ViatomEcgModel = keyof typeof viatomEcgModelProfiles;
export type ViatomEcgModelFamily<N extends ViatomEcgModel> =
  (typeof viatomEcgModelProfiles)[N]["family"];
/** Explicit selected product with independent serial/branch/firmware pins. INFO does not report the SDK selector;never infer it from the serial,device name or reserved bytes. */
export type ViatomEcgModelOptions<N extends ViatomEcgModel = ViatomEcgModel> =
  N extends ViatomEcgModel
    ? Omit<
        ViatomEcgOptions<ViatomEcgModelFamily<N>>,
        "family" | "expectedSerial" | "expectedBranch" | "expectedFirmware"
      > & {
        readonly profile: "ecg-models-sdk139-readonly";
        readonly model: N;
        /** Exact nonempty <=18-byte printable ASCII serial from an independently reviewed INFO. */
        readonly expectedSerial: string;
        /** Exact eight ASCII bytes;checked at setup and every getInfo. */
        readonly expectedBranch: string;
        /** Exact displayed tuple;copied at construction and checked at each INFO. */
        readonly expectedFirmware: readonly [number, number, number, number];
      }
    : never;
export type ViatomEcgModelDeviceOptions<
  N extends ViatomEcgModel = ViatomEcgModel,
> = N extends ViatomEcgModel ? Omit<ViatomEcgModelOptions<N>, "signal"> : never;
export type ViatomEcgModelMetadata<N extends ViatomEcgModel = ViatomEcgModel> =
  ViatomEcgMetadata<ViatomEcgModelFamily<N>> & {
    readonly profile: "ecg-models-sdk139-readonly";
    readonly model: N;
    /** Declared SDK selector,not an on-wire model claim. */
    readonly sdkModelId: (typeof viatomEcgModelProfiles)[N]["sdkModelId"];
    readonly identity: "selected-link-and-pinned-native-info";
  };
/** Native tools narrow by exact selected model:ER1/ER2 listFiles;ER3/Lepod getMode. All retain raw frames and bounded readFile/close. */
export type ViatomEcgModelConnection<
  N extends ViatomEcgModel = ViatomEcgModel,
> = {
  metadata(): ViatomEcgModelMetadata<N>;
} & ViatomEcgConnection<ViatomEcgModelFamily<N>>;
