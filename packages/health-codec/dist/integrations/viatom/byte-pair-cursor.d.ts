/** Internal finite cursor over an already-owned even body. No whole-recording arrays or per-record objects. */
export declare function createViatomBytePairCursor(body: Uint8Array): {
    read(records: number): {
        start: number;
        count: number;
        done: boolean;
        oxygenSaturation: Uint8Array<ArrayBuffer>;
        pulseRate: Uint8Array<ArrayBuffer>;
        raw: Uint8Array<ArrayBuffer>;
    };
    close(): void;
};
