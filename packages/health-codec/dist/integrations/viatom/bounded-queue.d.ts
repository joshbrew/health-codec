/** One bounded O(1) native FIFO. No overwrite,shift-copy or background drain. */
export declare function createViatomQueue<T>(capacity: number): {
    readonly size: number;
    push(value: T): void;
    shift(): T | null;
    clear(): number;
};
