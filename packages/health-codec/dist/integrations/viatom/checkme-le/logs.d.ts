import type { ViatomCheckmeLeLogKind, ViatomCheckmeLeLogOptions, ViatomCheckmeLeLog } from "./types.js";
/** Explicit Checkme LE list bytes,not Checkme Pro/Pod and not arbitrary .dat autodetection. Original reserved bytes survive. */
export declare function openViatomCheckmeLeLog<const K extends ViatomCheckmeLeLogKind>(input: Uint8Array, options: ViatomCheckmeLeLogOptions<K>): ViatomCheckmeLeLog<K>;
