import { type PullRoute } from "../../api/pull.js";
import type { OpenLifuExportKind, OpenLifuExportMap, OpenLifuExport, OpenLifuExportOptions } from "./export-types.js";
export interface OpenLifuExportSession<K extends OpenLifuExportKind> {
    readonly closed: boolean;
    readonly document: OpenLifuExport<K>;
    read(): Promise<OpenLifuExport<K>>;
    close(): {
        readonly released: true;
    };
}
type Route<K extends OpenLifuExportKind> = PullRoute<OpenLifuExportSession<K>, OpenLifuExport<K>> & {
    read(c: OpenLifuExportSession<K>): Promise<OpenLifuExport<K>>;
    select(d: OpenLifuExport<K>): OpenLifuExportMap[K];
};
type Routes<K extends OpenLifuExportKind> = {
    readonly profile: Route<K>;
} & (K extends "run" ? {
    readonly events: Route<K>;
} : {});
/** Finite metadata handle:start({text})→getProfile(),plus getEvents() for native Run records.
 * .api.connection().document retains exact text,typed native data and unparsed binary references.
 * One finite stream yields once;no file/network/device/backend access or clock inference. */
export declare function openLifuExportDevice<const K extends OpenLifuExportKind>(kind: K, options?: OpenLifuExportOptions): import("../../api/pull.js").PullDeviceDefinition<{
    readonly text: string;
}, OpenLifuExportSession<K>, OpenLifuExport<K>, Routes<K>>;
export {};
