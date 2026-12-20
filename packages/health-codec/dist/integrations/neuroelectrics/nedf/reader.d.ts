import type { NeuroelectricsNedfFile, NeuroelectricsNedfInput, NeuroelectricsNedfOptions } from "./types.js";
/** Random-access,constant-history NEDF reader. Blob/custom sources remain lazy;memory sources are bounded before snapshotting. */
export declare function openNeuroelectricsNedf(input: NeuroelectricsNedfInput, options?: NeuroelectricsNedfOptions): Promise<NeuroelectricsNedfFile>;
