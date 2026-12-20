import { type Prs1RecordWidths } from "./records.js";
import type { PhilipsPrs1Header, PhilipsPrs1Chunk } from "./types.js";
import type { PhilipsAsvEventProfile, PhilipsEventReading, PhilipsEventBatch } from "./event-types.js";
export declare function asvEventWidths(profile: PhilipsAsvEventProfile, h: PhilipsPrs1Header): Prs1RecordWidths;
export declare function decodeAsvEvents(profile: PhilipsAsvEventProfile, chunk: PhilipsPrs1Chunk, source: PhilipsEventReading["source"], max: number): PhilipsEventBatch<PhilipsAsvEventProfile>;
