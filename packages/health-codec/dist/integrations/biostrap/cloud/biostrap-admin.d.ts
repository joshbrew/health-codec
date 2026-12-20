import type { BiostrapReadResponse } from './biostrap.js';
import type { CloudTypedClient } from '../../../cloud/types.js';
import type { CloudContext, Json } from '../../../cloud/types.js';
export interface BiostrapRawExport {
    readonly userIds: readonly string[];
    readonly targetEmail: string;
    readonly from: string;
    readonly to: string;
    readonly sensors: readonly ('ppg' | 'accel' | 'gyro')[];
    readonly formats: readonly ('csv' | 'parquet')[];
    readonly anonymizeIds?: boolean;
}
/** Requesting raw data sends an upstream email. Every call requires explicit host authorization of recipients, users and purpose. */
export declare function createBiostrapExportClient(options: {
    readonly request: CloudContext['request'];
    readonly apiKey: string;
    readonly legacyEvoAccess: true;
    readonly authorize: (request: {
        readonly action: 'request';
        readonly export: BiostrapRawExport;
    } | {
        readonly action: 'status';
        readonly jobId: string;
    }) => void | Promise<void>;
}): CloudTypedClient<Readonly<{
    requestRaw(input: BiostrapRawExport): Promise<Json>;
    status(jobId: string): Promise<Json>;
}>, {
    requestRaw: BiostrapReadResponse<'requestRawDataDownload'>;
    status: BiostrapReadResponse<'getDataDownloadJobStatus'>;
}>;
/** Backend-only single-use SDK token issuance; no login/provisioning, persistence or native SDK dependency. */
export declare function createBiostrapSdkTokenClient(options: {
    readonly request: CloudContext['request'];
    readonly authentication: {
        readonly kind: 'sdk-key' | 'organization-key';
        readonly key: string;
    };
    readonly organizationId: string;
    readonly authorize: (principalId: string) => void | Promise<void>;
    readonly clock?: () => number;
}): Readonly<{
    mint(input: {
        readonly principalId: string;
        readonly expiresInSeconds?: number;
        readonly sdkKeyId?: string;
    }): Promise<{
        sdkToken: string;
        organizationId: string;
        sdkKeyId: string;
        expiresAt: string;
        expiresInSeconds: number;
        singleUse: true;
    }>;
}>;
