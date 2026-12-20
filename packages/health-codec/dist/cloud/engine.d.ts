import type { CloudAccount, CloudCredential, CloudEngineOptions, CloudMetric, CloudTarget, CloudWebhook } from './types.js';
export declare class CloudEngine {
    private readonly options;
    private readonly providers;
    private readonly store;
    private readonly clock;
    private readonly random;
    private readonly fetcher;
    private readonly maxConcurrency;
    private readonly timeout;
    private readonly maxRequests;
    private readonly maxRecords;
    private readonly maxBytes;
    private readonly controllers;
    private readonly tasks;
    private closed;
    private scheduled;
    private running;
    private timer?;
    constructor(options: CloudEngineOptions);
    /** Declared transport capabilities, not a claim that any real provider/data type has been implemented. */
    describeProvider(providerId: string): {
        id: string;
        environment: "production" | "sandbox";
        authKinds: readonly import("./types.js").CloudAuthKind[];
        metrics: Readonly<Record<string, CloudMetric>>;
        oauth: boolean;
        refresh: boolean;
        webhook: boolean;
        rate: import("./types.js").CloudRatePolicy;
    };
    private now;
    private open;
    private provider;
    private event;
    private call;
    private authorize;
    private account;
    private metric;
    private granted;
    private bounded;
    private context;
    link(input: {
        readonly principalId: string;
        readonly target: CloudTarget;
        readonly credential: CloudCredential;
        readonly replaceGeneration?: string;
    }): Promise<CloudAccount>;
    beginAuthorization(input: {
        readonly principalId: string;
        readonly target: CloudTarget;
        readonly replaceGeneration?: string;
    }): Promise<{
        authorizationUrl: string;
    }>;
    completeAuthorization(input: {
        readonly principalId: string;
        readonly providerId: string;
        readonly state: string;
        readonly code: string;
    }): Promise<CloudAccount>;
    enqueue(input: {
        readonly principalId: string;
        readonly accountId: string;
        readonly metric: string;
    }): Promise<void>;
    /** Re-read one resource through an opted-in provider. No caller payload, upstream event time or deletion claim is accepted. */
    enqueueObject(input: {
        readonly principalId: string;
        readonly accountId: string;
        readonly metric: string;
        readonly objectId: string;
    }): Promise<void>;
    schedule(input: {
        readonly principalId: string;
        readonly accountId: string;
        readonly metric: string;
        readonly everyMs: number | null;
    }): Promise<void>;
    private queue;
    ingestWebhook(providerId: string, input: CloudWebhook): Promise<{
        duplicate: boolean;
        queued: number;
    }>;
    private refresh;
    private verifyCredential;
    private execute;
    runDue(options?: {
        readonly maxJobs?: number;
    }): Promise<readonly {
        accountId: string;
        metric: string;
        code: string;
    }[]>;
    /** Explicitly starts one scheduler timer for all accounts; constructing/importing the API starts nothing. */
    start(): void;
    private wake;
    private tick;
    read(input: {
        readonly principalId: string;
        readonly accountId: string;
        readonly metric: string;
        readonly after?: number;
        readonly limit?: number;
    }): Promise<{
        records: import("./types.js").CloudRecord[];
        after: number;
    }>;
    status(input: {
        readonly principalId: string;
        readonly accountId: string;
    }): Promise<{
        account: CloudAccount;
        jobs: {
            metric: string;
            state: string;
            dueAtMs: number;
            attempts: number;
            code: string | null;
        }[];
    }>;
    disconnect(input: {
        readonly principalId: string;
        readonly accountId: string;
    }): Promise<void>;
    /** Remove the account's live credentials, data, jobs and pending authorizations. Host owns backups/WAL/other copies. */
    purgeAccount(input: {
        readonly principalId: string;
        readonly accountId: string;
    }): Promise<{
        records: number;
        oauthTransactions: number;
    }>;
    stop(): Promise<void>;
}
export declare const createCloudEngine: (options: CloudEngineOptions) => CloudEngine;
