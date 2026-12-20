import type {
  IsmrmrdHdf5Options,
  IsmrmrdHdf5Recording,
  IsmrmrdHdf5DeviceOptions,
} from "health-codec/files/ismrmrd-hdf5";
import { ismrmrdHdf5Device as defineDevice } from "health-codec/files/ismrmrd-hdf5";
export interface IsmrmrdHdf5FileOptions extends IsmrmrdHdf5Options {
  /** Host-authorized absolute local HDF5 container path. No URLs,sibling discovery or arbitrary file reads. */ readonly path: string;
  /** Explicit existing interpreter;default python on Windows,python3 elsewhere. No installer is invoked. */ readonly pythonPath?: string;
  /** Default32GiB,max1TiB. HDF5 chunk,VLEN and output limits are separately enforced. */ readonly maxFileBytes?: number;
  /** Initialization/per-request deadline,default30s,max120s. Expiry kills this owned child and rejects pending work. */ readonly timeoutMs?: number;
  /** Override only active request deadlines;default timeoutMs. Consumer pauses never consume it. */ readonly readTimeoutMs?: number;
}
export declare const ismrmrdHdf5Requirements: Readonly<{
  runtime: "Python >=3.11";
  testedH5py: "3.15.1";
  testedHdf5: "1.14.6";
  install: string;
  implicitDownloads: false;
  browserNative: false;
}>;
/** Owns one optional isolated Python/HDF5 process. Native VLEN allocation callbacks enforce the per-read payload budget before allocating.
 * Built-in HDF5 chunk filters only;external/symbolic links,external raw storage,virtual datasets and dynamic plugins are rejected/disabled.
 * No acquisition/reconstruction/vendor code or SDK is loaded. */
export declare function openIsmrmrdHdf5File(
  options: IsmrmrdHdf5FileOptions,
): Promise<IsmrmrdHdf5Recording>;
export declare function ismrmrdHdf5Device(): ReturnType<
  typeof defineDevice<IsmrmrdHdf5FileOptions>
>;
