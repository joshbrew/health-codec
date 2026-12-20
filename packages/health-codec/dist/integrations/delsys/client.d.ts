import type { TrignoClientOptions, TrignoConnection } from "./types.js";
/** Independent owned Trigno coordinator. Native transport runs outside the browser when TCP is required. */
export declare function createTrignoConnection(input: TrignoClientOptions): TrignoConnection;
