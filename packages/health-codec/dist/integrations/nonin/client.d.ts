import type { NoninFormat, NoninOptions, NoninConnection } from "./types.js";
/** Read-only OEM III Rev J acquisition. Host selects native UART mode. Shared owner/lifecycle also fences other Nonin routes. */
export declare function connectNonin<const F extends NoninFormat>(input: NoninOptions<F>): Promise<NoninConnection<F>>;
