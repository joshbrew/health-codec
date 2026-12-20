import { pullDevice, type PullRoute } from "../../api/pull.js";
import { OpenLifuError as E } from "./types.js";
import { fields } from "./queries.js";
import { parseOpenLifuExport, exportOptions } from "./exports.js";
import type {
  OpenLifuExportKind,
  OpenLifuExportMap,
  OpenLifuExport,
  OpenLifuExportOptions,
} from "./export-types.js";
export interface OpenLifuExportSession<K extends OpenLifuExportKind> {
  readonly closed: boolean;
  readonly document: OpenLifuExport<K>;
  read(): Promise<OpenLifuExport<K>>;
  close(): { readonly released: true };
}
type Route<K extends OpenLifuExportKind> = PullRoute<
  OpenLifuExportSession<K>,
  OpenLifuExport<K>
> & {
  read(c: OpenLifuExportSession<K>): Promise<OpenLifuExport<K>>;
  select(d: OpenLifuExport<K>): OpenLifuExportMap[K];
};
type Routes<K extends OpenLifuExportKind> = {
  readonly profile: Route<K>;
} & (K extends "run" ? { readonly events: Route<K> } : {});
/** Finite metadata handle:start({text})→getProfile(),plus getEvents() for native Run records.
 * .api.connection().document retains exact text,typed native data and unparsed binary references.
 * One finite stream yields once;no file/network/device/backend access or clock inference. */
export function openLifuExportDevice<const K extends OpenLifuExportKind>(
  kind: K,
  options: OpenLifuExportOptions = {},
) {
  const o = exportOptions(kind, options);
  const route = {
    read: (c: OpenLifuExportSession<K>) => c.read(),
    select: (d: OpenLifuExport<K>) => d.native,
  };
  return pullDevice<
    { readonly text: string },
    OpenLifuExportSession<K>,
    OpenLifuExport<K>,
    Routes<K>
  >({
    id: "openlifu-export:" + kind,
    transport: "file",
    routes: (kind === "run"
      ? { profile: route, events: route }
      : { profile: route }) as Routes<K>,
    isDone: () => true,
    connect(input, signal) {
      const setup = fields(input, ["text"]);
      if (typeof setup.text !== "string") throw new E("input");
      if (signal.aborted) throw new E("aborted");
      let document: OpenLifuExport<K> | undefined = parseOpenLifuExport(
        kind,
        setup.text,
        o,
      );
      const current = () => {
        if (!document) throw new E("closed");
        return document;
      };
      return Object.freeze({
        get closed() {
          return !document;
        },
        get document() {
          return current();
        },
        read: async () => current(),
        close: () => {
          document = undefined;
          return Object.freeze({ released: true as const });
        },
      });
    },
  });
}
