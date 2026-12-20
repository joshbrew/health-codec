import { type ViatomOxyFileSetup, type ViatomOxyFileOptions, type ViatomOxyFileMetadata, type ViatomOxyFileConnection } from "../oxy-file.js";
import { viatomSiProfiles, type ViatomSiModel } from "./types.js";
export type ViatomSiFileSetup<M extends ViatomSiModel = ViatomSiModel> = ViatomOxyFileSetup<"oxy-si-files-sdk139-plaintext", M, "oxy">;
export type ViatomSiFileOptions<M extends ViatomSiModel = ViatomSiModel> = ViatomOxyFileOptions<"oxy-si-files-sdk139-plaintext", M, "oxy">;
export interface ViatomSiFileMetadata<M extends ViatomSiModel = ViatomSiModel> extends ViatomOxyFileMetadata<"oxy-si-files-sdk139-plaintext", M, (typeof viatomSiProfiles)[M], "oxy-si", "oxy-si-classic40-stored-sdk139", "oxy"> {
}
export interface ViatomSiFileConnection<M extends ViatomSiModel = ViatomSiModel> extends ViatomOxyFileConnection<ViatomSiFileMetadata<M>, "oxy"> {
}
export declare function snapshotSiFile<M extends ViatomSiModel>(input: ViatomSiFileOptions<M>): ViatomSiFileOptions<M>;
/** Si classic14839 file channel only. Normal INFO14 is JSON and pins file identity;box INFO1D/dual A5 feeds are separate.
 * listFiles reads INFO.FileList,not the SDK's unimplemented file-list method/F1. Known-name03/04/05 bytes remain untouched. */
export declare function createViatomSiFile<const M extends ViatomSiModel>(input: ViatomSiFileOptions<M>): ViatomSiFileConnection<M>;
