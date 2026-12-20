import { type Glasses3Client, type Glasses3Options } from "./types.js";
/** Explicit native connection. Device registration is inert;this function opens one selected standard WebSocket. */
export declare function connectGlasses3(input: Glasses3Options): Promise<Glasses3Client>;
