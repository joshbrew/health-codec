import type { IsmrmrdByteSource, IsmrmrdOptions, IsmrmrdRecording } from "./types.js";
/** No reads until next(); one pending next(),one bounded input tail and one message allocation. Source ownership transfers on open. */
export declare function openIsmrmrd(source: IsmrmrdByteSource, options?: IsmrmrdOptions): IsmrmrdRecording;
/** Browser File/Blob binary stream source. Does not decode HDF5 containers or infer file formats. */
export declare function ismrmrdBlobSource(blob: Blob): IsmrmrdByteSource;
