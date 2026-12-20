import type { ViatomCheckmeLeDownloadOptions } from "../checkme-le/native-types.js";
/** Shared bounds for a classic file transfer followed by strict finite list validation. */
export interface ViatomCheckmeLogDownloadOptions extends ViatomCheckmeLeDownloadOptions {
    /** Default1000000,hard8000000 rows;independent of the byte cap. */ readonly maxRecords?: number;
}
