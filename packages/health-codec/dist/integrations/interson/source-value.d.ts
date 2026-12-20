/** Bound and own provider DTO values without serializing RF or guessing clocks. No getters/toJSON/iterators run. */
export declare function intersonNativeSnapshot<T>(input: T, limits: {
    bytes: number;
    nodes: number;
    depth: number;
}): {
    value: T;
    bytes: number;
};
