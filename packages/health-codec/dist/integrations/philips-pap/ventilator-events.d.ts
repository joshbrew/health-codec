import { type Prs1RecordWidths } from "./records.js";
import type { PhilipsPrs1Header, PhilipsPrs1Chunk } from "./types.js";
import type { PhilipsEventBatch, PhilipsEventReading } from "./event-types.js";
import type { PhilipsVentilatorEventProfile } from "./ventilator-event-types.js";
/** Validate declared geometry without reading a body. No channel-code -> sensor mapping or tentative final-interval repair. */
export declare function ventilatorEventWidths(profile: PhilipsVentilatorEventProfile, h: PhilipsPrs1Header, maxRecords?: number): Prs1RecordWidths;
export declare function decodeVentilatorEvents(profile: PhilipsVentilatorEventProfile, chunk: PhilipsPrs1Chunk, source: PhilipsEventReading["source"], max: number): PhilipsEventBatch<PhilipsVentilatorEventProfile>;
