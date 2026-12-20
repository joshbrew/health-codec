import type { ViatomAutomaticPolicy } from "../oxy-auto/types.js";
import { viatomSiProfiles, type ViatomSiOptions, type ViatomSiModel, type ViatomSiConnection } from "./types.js";
/** Own literal model policy with explicit dual-channel hooks;shared automatic lifecycle/projections stay canonical. */
export declare function viatomSiPolicy<const M extends ViatomSiModel>(model: M): ViatomAutomaticPolicy<"oxy-si-sdk139-plaintext", M, (typeof viatomSiProfiles)[M], "oxy-si">;
/** Selected Si dual-service classic1D INFO38 plus A5 automatic controls/feeds. No encryption/clock/file workflow is inferred. */
export declare function createViatomSi<const M extends ViatomSiModel>(input: ViatomSiOptions<M>): ViatomSiConnection<M>;
