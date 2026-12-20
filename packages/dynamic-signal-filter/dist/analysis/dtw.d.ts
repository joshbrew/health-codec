/** Banded multichannel DTW with two-row storage and optional explicit recency weighting.
 * Recency weighting here is a documented exponential policy, NOT a claimed reproduction of a paywalled paper.
 * Normalize channels explicitly first if different amplitudes/units should carry equal weight.
 */
export declare function dtwDistance(a: readonly ArrayLike<number>[], b: readonly ArrayLike<number>[], options?: {
    radiusSamples?: number;
    recencyDecay?: number;
    maxCells?: number;
}): {
    cost: number;
    distance: number;
    pathLength: number;
    cells: number;
};
