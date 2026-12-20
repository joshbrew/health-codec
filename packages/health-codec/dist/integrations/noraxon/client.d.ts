import { type NoraxonClient, type NoraxonControlledClient, type NoraxonClientOptions } from "./types.js";
/** Typed native HTTP tools for one explicit MR origin. Controls require allowControl:true; nothing is fetched until a method is called. */
export declare function createNoraxonClient(options: NoraxonClientOptions & {
    readonly allowControl: true;
}): NoraxonControlledClient;
export declare function createNoraxonClient(options: NoraxonClientOptions): NoraxonClient;
