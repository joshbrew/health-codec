import type {
  ViatomCheckmeLeNativeOptions,
  ViatomCheckmeLeInfoPins,
  ViatomCheckmeLeInfo,
  ViatomCheckmeLeNativeMetadata,
  ViatomCheckmeLeNativeConnection,
  ViatomCheckmeLeDownload,
} from "../checkme-le/native-types.js";
import type { ViatomCheckmeLogDownloadOptions } from "../checkme/types.js";
import type {
  ClassicCheckmeNativeSource,
  ClassicCheckmeSource,
  ClassicCheckmeAcquisition,
} from "../checkme/acquire.js";
import type {
  ViatomCheckmeProLogKind,
  ViatomCheckmeProSelection,
  ViatomCheckmeProLogHeader,
} from "./types.js";

/** All six fields must match the selected device before file or clock commands. No product name/firmware defaults. */
export interface ViatomCheckmeProInfoPins extends ViatomCheckmeLeInfoPins {
  readonly BranchCode: string;
}
export interface ViatomCheckmeProInfo extends ViatomCheckmeLeInfo {
  readonly BranchCode: string;
}
/** Selected Pro classic file/control dialect. Unsolicited A55A live frames are not accepted by this client. */
export interface ViatomCheckmeProNativeOptions extends Omit<
  ViatomCheckmeLeNativeOptions, "profile" | "expectedInfo"
> {
  readonly profile: "checkme-pro-classic-v1";
  readonly expectedInfo: ViatomCheckmeProInfoPins;
}
export interface ViatomCheckmeProNativeMetadata extends Omit<
  ViatomCheckmeLeNativeMetadata, "profile" | "info"
> {
  readonly profile: "checkme-pro-classic-v1";
  readonly info: ViatomCheckmeProInfo;
}
/** Canonical classic download/clock/stats/close tools plus Pro-selected list validation.
 * readFile returns original opaque bytes;it does not decode ECG/sleep recording bodies.
 */
export interface ViatomCheckmeProNativeConnection extends Omit<
  ViatomCheckmeLeNativeConnection, "getInfo" | "metadata" | "readLog"
> {
  getInfo(): Promise<ViatomCheckmeProInfo>;
  metadata(): ViatomCheckmeProNativeMetadata;
  /** Explicit scoped/unscoped filename,03/04/05 download and END acknowledgement,then strict nine-list size/row validation. Device user is never inferred from source.targetUserId. */
  readLog<const K extends ViatomCheckmeProLogKind>(
    selection: ViatomCheckmeProSelection<K> & { readonly kind: K },
    options?: ViatomCheckmeLogDownloadOptions,
  ): Promise<ViatomCheckmeLeDownload & {
    readonly selection: ViatomCheckmeProSelection<K>;
    readonly metadata: ViatomCheckmeProLogHeader<K>;
  }>;
}
/** Native acquisition is opt-in;download caps/callbacks stay host-owned and session cancellation is supplied by the common device. */
export type ViatomCheckmeProNativeSource = ClassicCheckmeNativeSource<
  "checkme-pro-classic-v1", ViatomCheckmeProInfoPins
>;
/** Exactly one host byte loader or native session configuration. No second factory/workflow for native lists. */
export type ViatomCheckmeProSourceOptions = ClassicCheckmeSource<
  "checkme-pro-classic-v1", ViatomCheckmeProInfoPins
>;
/** Identity/download/END/close evidence without a duplicate full-file buffer. */
export type ViatomCheckmeProAcquisition = ClassicCheckmeAcquisition<
  "checkme-pro-classic-v1", ViatomCheckmeProInfoPins
>;
