import type { WeartCommand, WeartCommandScope } from "./types.js";
/** Produce one complete '~'-terminated native command. No socket, timer, SDK or actuator is touched.
 * Force/velocity remain full native vectors. A future managed executor must enforce its own units,
 * finite hold, target ownership, worker watchdog and output authorization before writing these bytes.
 */
export declare function encodeWeartCommand(request: WeartCommand): Uint8Array;
/** Pure classifier for an embedding executor's allowlist; this is not an authorization grant. */
export declare function weartCommandScope(request: WeartCommand): WeartCommandScope;
