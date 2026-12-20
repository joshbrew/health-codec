import type { BinaryFileSource } from '../../files/binary.js';
/** Read-only, host-authenticated Empatica study object access. No bundled keys, AWS signing, guessed REST URLs or implicit public access. */
export declare class EmpaticaStoreError extends Error {
    readonly code: 'input' | 'ownership' | 'source' | 'version' | 'capacity' | 'aborted' | 'busy';
    constructor(code: 'input' | 'ownership' | 'source' | 'version' | 'capacity' | 'aborted' | 'busy');
}
export interface EmpaticaStudyBinding {
    readonly bucket: string;
    /** Exact host-approved prefix ending in /. Include v2/organization/study/site/participant_data/... as authorized. */
    readonly prefix: string;
    readonly ownerId: string;
    readonly targetUserId: string;
}
export interface EmpaticaObject {
    readonly key: string;
    readonly etag: string;
    readonly size: number;
    readonly lastModifiedMs?: number;
}
export interface EmpaticaObjectDriver {
    /** Use approved AWS credentials server-side. maxKeys must be forwarded as the page limit. */
    list(request: {
        readonly bucket: string;
        readonly prefix: string;
        readonly continuation?: string;
        readonly maxKeys: number;
        readonly signal?: AbortSignal;
    }): Promise<{
        readonly objects: readonly EmpaticaObject[];
        readonly continuation?: string;
    }>;
    /** Exact byte range [offset,offset+length); enforce If-Match on EVERY request and return the actual response ETag. */
    read(request: {
        readonly bucket: string;
        readonly key: string;
        readonly etag: string;
        readonly offset: number;
        readonly length: number;
        readonly signal?: AbortSignal;
    }): Promise<{
        readonly etag: string;
        readonly bytes: Uint8Array;
    }>;
}
export interface EmpaticaCheckpoint {
    readonly key: string;
    readonly etag: string;
}
export interface EmpaticaDataAccessOptions {
    readonly binding: EmpaticaStudyBinding;
    readonly driver: EmpaticaObjectDriver;
    /** Rechecked before and after each host request and before delivering a file to an ingestion callback. */
    readonly authorize: (binding: EmpaticaStudyBinding, operation: 'list' | 'read' | 'ingest', object?: EmpaticaObject) => void | Promise<void>;
    readonly maxPageSize?: number;
    readonly maxObjectBytes?: number;
    readonly maxRangeBytes?: number;
}
/** Host driver is explicitly injected: signed S3 SDK/range requests, private proxy or local fixture. Importing never contacts AWS.
 * Storage ownership and patient authorization are host decisions; prefix constraints additionally prevent accidental cross-study reads. */
export declare function createEmpaticaDataAccess(options: EmpaticaDataAccessOptions): Readonly<{
    binding: Readonly<{
        bucket: string;
        prefix: string;
        ownerId: string;
        targetUserId: string;
    }>;
    list: (request?: {
        readonly continuation?: string;
        readonly signal?: AbortSignal;
    }) => Promise<Readonly<{
        objects: readonly EmpaticaObject[];
        continuation: string | undefined;
    }>>;
    file: (value: EmpaticaObject) => BinaryFileSource;
    poll: (request: {
        readonly checkpoint?: readonly EmpaticaCheckpoint[];
        readonly maxPages?: number;
        readonly maxObjects?: number;
        readonly signal?: AbortSignal;
        readonly onObject: (object: EmpaticaObject, source: BinaryFileSource) => void | Promise<void>;
    }) => Promise<Readonly<{
        complete: true;
        pages: number;
        listed: number;
        ingested: number;
        checkpoint: readonly Readonly<{
            key: string;
            etag: string;
        }>[];
    }>>;
}>;
