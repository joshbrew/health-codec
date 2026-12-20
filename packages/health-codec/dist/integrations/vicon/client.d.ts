import { type ViconConnection, type ViconOscOptions } from "./types.js";
/** Own a selected passive OSC feed. No frame joining,discovery,SDK import,polling,recording or control command. */
export declare function connectViconOsc(input: ViconOscOptions): Promise<ViconConnection>;
