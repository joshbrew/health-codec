import { type GoDirectOptions, type GoDirectConnection } from "./types.js";
/** Independent event-driven session. Discovery reads every available channel;acquisition is opt-in and carries no inferred hardware clock. */
export declare function createGoDirect(input: GoDirectOptions): GoDirectConnection;
/** Await discovery;failure closes only the owned transport and returns a sanitized GoDirectError. */
export declare function openGoDirect(options: GoDirectOptions): Promise<GoDirectConnection>;
