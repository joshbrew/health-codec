import type { EventModel } from './types.js';
import type { EventFeatureClassifier } from './scanner.js';
export interface OnnxEventMetadata {
    version: 1;
    inputName: 'features';
    outputName: 'scores';
    featureNames: string[];
    labels: string[];
    model: EventModel;
}
/** Read the embedded recipe, units, labels and learned durations from an exported .onnx.
 * Bounded protobuf field traversal only; this does not execute or validate arbitrary model graphs.
 */
export declare function readEventOnnxMetadata(modelBytes: Uint8Array): OnnxEventMetadata;
/** Export fitted centroid-distance inference as standard ONNX IR8/opset13 tensor ops.
 * The small model needs no tree-ensemble extension or Python. Scores exactly follow the JS feature classifier
 * within float32 precision: 1/(1+sqrt(mean(((x-classMean)/trainingScale)^2))). Scores are NOT probabilities.
 */
export declare function exportEventOnnx(model: EventModel): {
    bytes: Uint8Array;
    metadata: OnnxEventMetadata;
};
/** Host-injected ORT contract: no runtime is imported or downloaded by this package. */
export interface OnnxEventRuntime {
    Tensor: new (type: 'float32', values: Float32Array, dims: readonly number[]) => unknown;
    InferenceSession: {
        create(model: Uint8Array, options?: Record<string, unknown>): Promise<{
            run(input: Record<string, unknown>): Promise<Record<string, {
                data: ArrayLike<number>;
                dims: readonly number[];
            }>>;
            release(): Promise<void> | void;
        }>;
    };
}
export declare function createOnnxEventClassifier(runtime: OnnxEventRuntime, modelBytes: Uint8Array, metadata?: OnnxEventMetadata, options?: Record<string, unknown>): Promise<EventFeatureClassifier>;
