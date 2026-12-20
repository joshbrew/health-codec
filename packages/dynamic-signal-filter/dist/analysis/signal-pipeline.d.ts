import type { SignalPipeline, SignalPipelineOptions } from './signal-pipeline-types.js';
export type * from './signal-pipeline-types.js';
/** Portable, bounded label → fit → tag/filter pipeline. Uses the existing classifier
 * and reference filters; imports no GPU, ONNX, device or server runtime. For background
 * computation use the same handle from analysis/browser or analysis/node.
 */
export declare function createSignalPipeline(options: SignalPipelineOptions): SignalPipeline;
