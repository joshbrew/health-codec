import type { BidsFile, BidsOptions, BidsDataset } from "./types.js";
export declare function bidsBlobFile(path: string, blob: Blob): BidsFile;
/** Browser directory selection. root is the explicit leading directory in File.webkitRelativePath; it is never guessed. */
export declare function bidsBrowserFiles(input: Iterable<File>, root: string, maxFiles?: number): readonly BidsFile[];
/** Opens one explicit dataset inventory. No directory traversal, filesystem/network APIs, backend imports, or eager recording reads. */
export declare function openBidsDataset(input: Iterable<BidsFile>, options?: BidsOptions): Promise<BidsDataset>;
