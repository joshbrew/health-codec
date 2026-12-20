import { type SdcDecodeOptions, type SdcDecoded, type SdcElement } from "./types.js";
import type { SdcMessageName, SdcTypeMap } from "./model.js";
export declare const sdcNamespaces: Readonly<{
    pm: "http://standards.ieee.org/downloads/11073/11073-10207-2017/participant";
    msg: "http://standards.ieee.org/downloads/11073/11073-10207-2017/message";
    ext: "http://standards.ieee.org/downloads/11073/11073-10207-2017/extension";
    xsd: "http://www.w3.org/2001/XMLSchema";
}>;
/** Exact lexical unsigned integer; never passes through a JavaScript number. */
export declare function sdcUnsigned(value: string, bits?: 32 | 64): bigint;
/** Decode a pinned BICEPS type from an explicitly supplied element. No discovery,fetch,DOM or schema execution. */
export declare function decodeSdcElement<T extends keyof SdcTypeMap>(input: string | Uint8Array, type: T, options?: SdcDecodeOptions): Promise<SdcElement<T>>;
/** SOAP 1.2 envelope or bare BICEPS message. Returns fully typed expected fields alongside exact input bytes. */
export declare function decodeSdcMessage<N extends SdcMessageName = SdcMessageName>(input: string | Uint8Array, options?: SdcDecodeOptions & {
    readonly expected?: N;
}): Promise<SdcDecoded<N>>;
