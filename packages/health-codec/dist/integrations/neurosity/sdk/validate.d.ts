import type { NeurosityDeviceInfo, NeurosityReading, NeurosityStream } from './models.js';
export declare class NeurosityError extends Error {
    readonly code: 'invalid-output' | 'aborted' | 'closed' | 'busy' | 'identity-changed' | 'source-error' | 'capacity' | 'unsupported' | 'sdk-reused';
    constructor(code: 'invalid-output' | 'aborted' | 'closed' | 'busy' | 'identity-changed' | 'source-error' | 'capacity' | 'unsupported' | 'sdk-reused');
}
/** Bounded estimate includes extension fields/backing arrays; rejects cycles, getters, shared buffers and excessive depth.
 * Raw event identity is preserved. This traversal allocates no JSON or copy of the sample data.
 */
export declare function neurosityRetainedBytes(value: unknown, maxBytes?: number): number;
export declare function validateNeurosityDevice(value: unknown): asserts value is NeurosityDeviceInfo;
/** Validate only the selected stream's documented output. No hard-coded 250/256 Hz or eight-channel assumption. */
export declare function validateNeurosityReading(kind: NeurosityStream, native: unknown, device: NeurosityDeviceInfo): number;
export declare function neurosityReadingBytes(reading: NeurosityReading): number;
