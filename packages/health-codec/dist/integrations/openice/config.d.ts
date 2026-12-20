import type { OpenIceReaders, OpenIceSelection } from "./types.js";
import type { OpenIceTopic } from "./model.js";
export declare const openIceTopics: readonly OpenIceTopic[];
export declare function openIceBound(n: number | undefined, def: number, max: number): number;
export declare function openIceString(v: unknown, max: number, latin?: boolean, empty?: boolean): v is string;
export declare function openIceReaders<const R extends OpenIceReaders>(input: R): R;
export declare function openIceSelection<const R extends OpenIceReaders>(input: OpenIceSelection<R>): OpenIceSelection<R>;
