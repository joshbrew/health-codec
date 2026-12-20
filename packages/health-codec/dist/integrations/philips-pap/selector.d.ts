import type { PhilipsPrs1Selector } from "./types.js";
/** Internal shared admission before opening a selected handle;never silently erase malformed selector values by spreading. */
export declare function prs1Selector<S extends PhilipsPrs1Selector = {}>(input?: S): S;
