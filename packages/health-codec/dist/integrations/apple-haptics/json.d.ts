/** Internal own-data JSON writer shared by AHAP and native requests;not a new wire format. */
export declare function stringifyAppleJson(document: unknown, bounds: {
    readonly maxBytes: number;
    readonly maxValues: number;
    readonly maxDepth: number;
}, error: (code: "input" | "capacity") => Error): string;
