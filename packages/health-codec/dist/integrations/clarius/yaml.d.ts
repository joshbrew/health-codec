import type { ClariusSidecarParseOptions, ClariusSidecarObject } from "./sidecar-types.js";
export declare function parseOptions(input?: ClariusSidecarParseOptions): Readonly<{
    maxDocumentBytes: number;
    maxValues: number;
    maxDepth: number;
    maxLineBytes: number;
    magnetometerUnit: "unresolved" | "gauss" | "earth-field-normalized";
}>;
export declare function textBytes(text: string): number;
/** Selected Clarius mapping/sequence/flow dialect,including its non-YAML concatenated TGC scalar.
 * Deliberately not a general YAML loader:tags,anchors,aliases,merge keys and multiline scalars reject. */
export declare function parseNativeYaml(text: string, options: ReturnType<typeof parseOptions>): ClariusSidecarObject;
export declare function object(v: unknown): v is ClariusSidecarObject;
