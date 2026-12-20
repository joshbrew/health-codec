import { type Glasses3JsonObject } from "./types.js";
export declare function g3Integer(value: number, min: number, max: number): number;
export declare function g3Object(v: unknown): v is Glasses3JsonObject;
export declare function g3Text(v: unknown): asserts v is string;
export declare function g3Parse(text: string, max: number): Glasses3JsonObject;
interface Entry {
    readonly path: string;
    readonly kind: "property" | "action" | "signal";
    readonly type?: string;
    readonly writable?: boolean;
    readonly nullable?: boolean;
    readonly args?: readonly string[];
    readonly result?: string | null;
}
export declare function g3Entry(path: string, kind: Entry["kind"]): Entry;
export declare function g3ObjectPath(path: string): void;
export declare function g3Value(type: string | null | undefined, value: unknown, nullable?: boolean): void;
export declare function g3Args(entry: Entry, args: unknown): void;
export declare function g3Action(entry: Entry, value: unknown): void;
export declare function g3Sensor(kind: string, data: unknown): void;
export declare function g3Signal(entry: Entry, value: unknown): void;
export declare function g3Property(entry: Entry, value: unknown): void;
export {};
