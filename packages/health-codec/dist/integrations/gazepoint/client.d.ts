import { type GazepointOptions, type GazepointConnection } from "./types.js";
/** Single owned TCP reader/control writer. Commands and common consumption are mutually exclusive.
 * No background reader, polling, reconnection or runtime downloads. Peer/socket buffers can overflow while idle.
 * Deadline/fault/abort closes the link; an unclean/unsettled native close quarantines its object against reuse.
 */
export declare function connectGazepoint(input: GazepointOptions): Promise<GazepointConnection>;
