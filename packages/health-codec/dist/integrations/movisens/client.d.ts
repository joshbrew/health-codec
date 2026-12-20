import { type MovisensOptions, type MovisensConnection } from "./types.js";
/** Immediate owned connection with explicit readiness;allows the common coordinator to cancel setup while native I/O is pending. */
export declare function createMovisens<const W extends boolean = false>(input: MovisensOptions<W>): MovisensConnection<W>;
/** Explicit native setup;no measurement/time/delete/security writes are performed automatically. */
export declare function openMovisens<const W extends boolean = false>(options: MovisensOptions<W>): Promise<MovisensConnection<W>>;
