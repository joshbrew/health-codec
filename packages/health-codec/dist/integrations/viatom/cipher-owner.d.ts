import { type ViatomCipherFactory, type ViatomCipherSession } from "./types.js";
/** Internal canonical cipher ownership/key erasure/late-factory cleanup. Callers supply their bounded lifecycle and await close receipts. */
export declare function createViatomCipherOwner(context: {
    readonly signal: AbortSignal;
    readonly maxPayloadBytes: number;
}): {
    readonly provider: ViatomCipherSession | undefined;
    readonly closedReceipt: boolean | null;
    close: () => Promise<void>;
    encrypt: (bytes: Uint8Array) => Promise<Uint8Array<ArrayBufferLike>>;
    decrypt: (bytes: Uint8Array) => Promise<Uint8Array<ArrayBufferLike>>;
    open(material: Uint8Array, factory: ViatomCipherFactory): Promise<void>;
};
