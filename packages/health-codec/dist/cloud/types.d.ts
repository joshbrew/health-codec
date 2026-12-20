export type Json = null | boolean | number | string | Json[] | {
    [key: string]: Json;
};
/** Attach an audited expected response map to an existing client tree without changing its arguments or loading a schema at runtime.
 * The JSON intersection reflects the transport's parsed JSON boundary. It is not full field validation.
 * Unlisted methods retain their original declarations; binary downloads and auth controls are not reshaped.
 */
export type CloudTypedClient<Client, Outputs> = {
    readonly [K in keyof Client]: K extends keyof Outputs ? Client[K] extends (...args: infer Args) => Promise<infer Raw> ? (...args: Args) => Promise<Outputs[K] & Raw> : Client[K] extends object ? CloudTypedClient<Client[K], Outputs[K]> : Client[K] : Client[K];
};
/** Expected JSON projection after an adapter removes named credential fields recursively. Unknown extensions remain unknown. */
export type CloudSanitized<Value, Keys extends string> = Value extends readonly (infer Item)[] ? readonly CloudSanitized<Item, Keys>[] : Value extends object ? {
    readonly [K in keyof Value as K extends string ? Lowercase<K> extends Lowercase<Keys> ? never : K : K]: CloudSanitized<Value[K], Keys>;
} : Value;
export type CloudAuthKind = 'oauth2' | 'api-key' | 'organization-key' | 'personal-token';
export interface CloudCredential {
    readonly kind: CloudAuthKind;
    readonly accessToken: string;
    readonly refreshToken?: string;
    readonly expiresAtMs?: number;
    readonly scopes: readonly string[];
    /** Bounded, encrypted provider grant metadata; never included in public account/status. */
    readonly providerData?: Json;
}
export interface CloudTarget {
    readonly id: string;
    readonly providerId: string;
    readonly ownerId: string;
    readonly targetUserId: string;
    /** Required for an organization key selecting a member; optional expected identity for OAuth. */
    readonly providerUserId?: string;
    readonly environment: 'sandbox' | 'production';
}
export interface CloudAccount extends CloudTarget {
    readonly providerUserId: string;
    readonly generation: string;
    readonly scopes: readonly string[];
    readonly status: 'active' | 'reauthorization-required' | 'revoked';
    readonly createdAtMs: number;
    readonly refreshPending: boolean;
    readonly verificationPending: boolean;
}
export type CloudAction = 'link' | 'enqueue' | 'schedule' | 'read' | 'disconnect' | 'purge' | 'sync';
export interface CloudAuthorization {
    readonly action: CloudAction;
    /** Undefined only for the explicitly started scheduler, never a request-supplied principal. */
    readonly principalId?: string;
    readonly target: CloudTarget | CloudAccount;
    readonly metric?: string;
}
export interface CloudMetric {
    readonly scopes: readonly string[];
    /** In addition to scopes (AND), require at least one of these grants when nonempty. */
    readonly anyScopes?: readonly string[];
    /** Minimum time between history cycles, including webhook/manual triggers. Pagination/object backlog can continue immediately. */
    readonly minIntervalMs: number;
    /** Opt in to host-authorized exact-object reconciliation; callbacks still cannot inject data or deletion claims. */
    readonly objectReconciliation?: boolean;
}
export interface RateWindow {
    readonly limit: number;
    readonly windowMs: number;
}
export interface CloudRatePolicy {
    /** Provider-documented relative-seconds reset header; used on HTTP 429, never guessed globally. */
    readonly resetAfterHeader?: string;
    /** Polar's two-window reset/usage/limit headers; scalar seconds remain the default. */
    readonly resetAfterHeaderFormat?: 'seconds' | 'polar-pairs';
    readonly app: readonly RateWindow[];
    readonly account?: readonly RateWindow[];
    readonly minRequestSpacingMs?: number;
}
export interface CloudRequest {
    readonly url: string;
    readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    readonly headers?: Readonly<Record<string, string>>;
    readonly body?: string;
    /** Preserve JSON integer tokens outside Number's safe range as decimal strings. */
    readonly numericMode?: 'json' | 'lossless-integers';
    /** Opt-in for documented plain-text responses such as Garmin Personal token exchange. Same byte/deadline limits. */
    readonly responseFormat?: 'json' | 'text';
    /** Declared acknowledgement endpoints may return a successful empty body (including HTTP 200). */
    readonly allowEmptyResponse?: boolean;
}
/** Native parsed JSON plus the bounded transport headers. A concrete client supplies its documented output type. */
export interface CloudResponse<Data = Json> {
    readonly data: Data;
    readonly headers: Readonly<Record<string, string>>;
}
export interface CloudContext {
    readonly target: CloudTarget;
    readonly credential: CloudCredential;
    readonly signal: AbortSignal;
    readonly nowMs: number;
    /** One durable, authenticated object notification. Does not replace the history cursor. */
    readonly notification?: CloudObjectNotification;
    /** The sole network route: bounded, origin-scoped, no redirects/cookies, quota accounting. */
    request(input: CloudRequest): Promise<CloudResponse>;
    /** Persist an app-wide gate for documented quotas reported inside successful HTTP bodies. */
    deferRequestsUntil(untilMs: number): Promise<void>;
}
export interface CloudProviderRecord<Data = Json> {
    readonly id: string;
    readonly revision?: string;
    readonly deleted?: boolean;
    readonly observedTimeMs?: number;
    /** Provider-preserving JSON, including units, original timestamps and quality fields. */
    readonly data?: Data;
}
export interface CloudPage<Data = Json> {
    readonly records: readonly CloudProviderRecord<Data>[];
    readonly cursor: Json;
    readonly hasMore: boolean;
}
/** Typed archive payloads, distinct from wire envelopes. The broad overload remains compatible with the scheduler. */
export type CloudTypedProvider<Outputs> = Omit<CloudProvider, 'fetchPage'> & {
    fetchPage<M extends keyof Outputs & string>(context: CloudContext & {
        readonly metric: M;
        readonly cursor: Json | null;
    }): Promise<CloudPage<Outputs[M] & Json>>;
    fetchPage(context: CloudContext & {
        readonly metric: string;
        readonly cursor: Json | null;
    }): Promise<CloudPage>;
};
export interface CloudWebhook {
    readonly headers: Readonly<Record<string, string>>;
    /** Exact bytes; never pre-parse before verifying a provider signature. */
    readonly body: Uint8Array;
}
export interface VerifiedCloudEvent {
    readonly id: string;
    readonly providerUserId: string;
    readonly metrics: readonly string[];
    readonly objects?: readonly {
        readonly metric: string;
        readonly notification: CloudObjectNotification;
    }[];
    /** Notification-only records, atomically stored with deduplication and follow-up enqueue. */
    readonly records?: readonly {
        readonly metric: string;
        readonly record: CloudProviderRecord;
    }[];
}
export interface CloudObjectNotification {
    readonly objectId: string;
    readonly eventTimeMs: number;
    readonly deleted: boolean;
}
export interface CloudOAuthConfig {
    readonly authorizationUrl: string;
    readonly clientId: string;
    readonly redirectUri: string;
    readonly scopes: readonly string[];
    readonly scopeSeparator?: ' ' | ',';
    /** Fixed-scope providers can omit the scope query parameter while retaining the grant ceiling internally. */
    readonly omitScopeParameter?: boolean;
    /** Provider-specific nonreserved authorization parameters, e.g. a documented demo mode. */
    readonly authorizationParameters?: Readonly<Record<string, string>>;
    /** Off only for a documented provider restriction; never silently retry without PKCE. */
    readonly pkce?: 'S256' | {
        readonly unsupportedReason: string;
    };
}
export interface CloudProvider {
    readonly id: string;
    readonly environment: 'sandbox' | 'production';
    readonly origins: readonly string[];
    readonly authKinds: readonly CloudAuthKind[];
    readonly metrics: Readonly<Record<string, CloudMetric>>;
    readonly rate: CloudRatePolicy;
    readonly maxConcurrency?: number;
    /** Synthetic/local host testing only. Every allowed HTTP origin must be literal loopback. */
    readonly allowHttpLoopback?: boolean;
    readonly oauth?: CloudOAuthConfig;
    verify(context: CloudContext): Promise<{
        readonly providerUserId: string;
        readonly scopes: readonly string[];
    }>;
    fetchPage(context: CloudContext & {
        readonly metric: string;
        readonly cursor: Json | null;
    }): Promise<CloudPage>;
    refresh?(context: CloudContext): Promise<CloudCredential>;
    /** Explicit trusted-provider capability for client-credentials re-grants. Default OAuth renewal still requires a refresh token. */
    readonly refreshWithoutToken?: boolean;
    exchangeCode?(context: Omit<CloudContext, 'credential'> & {
        readonly code: string;
        readonly verifier?: string;
        readonly redirectUri: string;
        readonly requestedScopes: readonly string[];
    }): Promise<CloudCredential>;
    /** This trusted provider function must verify authenticity AND its replay/freshness policy. */
    verifyWebhook?(input: CloudWebhook & {
        readonly nowMs: number;
        readonly signal: AbortSignal;
    }): Promise<VerifiedCloudEvent>;
}
export interface CloudRecord extends CloudProviderRecord {
    readonly source: {
        readonly transport: 'cloud';
        readonly providerId: string;
        readonly providerUserId: string;
        readonly accountId: string;
        readonly generation: string;
        readonly ownerId: string;
        readonly targetUserId: string;
        readonly environment: 'sandbox' | 'production';
    };
    readonly metric: string;
    readonly receivedTimeMs: number;
}
export interface CloudJob {
    readonly notification?: CloudObjectNotification;
    readonly notificationVersion?: string;
    readonly account: CloudAccount;
    readonly metric: string;
    readonly leaseId: string;
    readonly version: number;
    readonly attempts: number;
    readonly cursor: Json | null;
    readonly intervalMs: number | null;
}
export interface OAuthTransaction {
    readonly state: string;
    /** Bound to this one-use flow; cannot be supplied or changed at the callback. */
    readonly replaceGeneration?: string;
    readonly target: CloudTarget;
    readonly principalId: string;
    readonly verifier?: string;
    readonly redirectUri: string;
    readonly clientId: string;
    readonly scopes: readonly string[];
    readonly expiresAtMs: number;
}
export interface ClaimPolicy {
    readonly providerId: string;
    readonly maxConcurrency: number;
}
/** Each operation must be atomic across all instances sharing a database. Secrets are host-only. */
export interface CloudStoreOperations {
    createAccount: {
        input: {
            account: CloudAccount;
            credential: CloudCredential;
            replaceGeneration?: string;
        };
        output: void;
    };
    getAccount: {
        input: {
            id: string;
        };
        output: CloudAccount | null;
    };
    getCredential: {
        input: {
            id: string;
            generation: string;
        };
        output: CloudCredential | null;
    };
    putOAuth: {
        input: {
            transaction: OAuthTransaction;
            nowMs: number;
        };
        output: void;
    };
    takeOAuth: {
        input: {
            state: string;
            providerId: string;
            principalId: string;
            nowMs: number;
        };
        output: OAuthTransaction | null;
    };
    enqueue: {
        input: {
            accountId: string;
            generation: string;
            metric: string;
            nowMs: number;
            minIntervalMs: number;
            intervalMs?: number | null;
        };
        output: void;
    };
    enqueueObject: {
        input: {
            accountId: string;
            generation: string;
            metric: string;
            objectId: string;
            nowMs: number;
            minIntervalMs: number;
        };
        output: void;
    };
    webhookAccounts: {
        input: {
            providerId: string;
            providerUserId: string;
        };
        output: CloudAccount[];
    };
    webhook: {
        input: {
            providerId: string;
            event: VerifiedCloudEvent;
            nowMs: number;
            metrics: Readonly<Record<string, CloudMetric>>;
            authorized: readonly {
                accountId: string;
                generation: string;
                metrics: readonly string[];
            }[];
        };
        output: {
            duplicate: boolean;
            queued: number;
        };
    };
    claim: {
        input: {
            nowMs: number;
            leaseId: string;
            leaseUntilMs: number;
            maxConcurrency: number;
            providers: readonly ClaimPolicy[];
        };
        output: CloudJob | null;
    };
    reserve: {
        input: {
            accountId?: string;
            generation?: string;
            leaseId?: string;
            providerId: string;
            nowMs: number;
            rate: CloudRatePolicy;
        };
        output: number | null;
    };
    deferProvider: {
        input: {
            providerId: string;
            untilMs: number;
        };
        output: void;
    };
    markRefreshing: {
        input: {
            job: CloudJob;
            nowMs: number;
        };
        output: void;
    };
    replaceCredential: {
        input: {
            job: CloudJob;
            credential: CloudCredential;
            nowMs: number;
        };
        output: void;
    };
    confirmCredential: {
        input: {
            job: CloudJob;
            scopes: readonly string[];
            nowMs: number;
        };
        output: void;
    };
    cancelRefresh: {
        input: {
            job: CloudJob;
            nowMs: number;
        };
        output: void;
    };
    commitPage: {
        input: {
            job: CloudJob;
            page: CloudPage;
            nowMs: number;
            minIntervalMs: number;
        };
        output: void;
    };
    failJob: {
        input: {
            job: CloudJob;
            nowMs: number;
            dueAtMs: number;
            code: string;
            state: 'retry' | 'blocked' | 'reauthorization-required';
        };
        output: void;
    };
    disconnect: {
        input: {
            id: string;
            generation: string;
        };
        output: void;
    };
    /** Explicit host-authorized live-row erasure. Shared provider quota/deduplication state is retained. */
    purgeAccount: {
        input: {
            id: string;
            generation: string;
        };
        output: {
            records: number;
            oauthTransactions: number;
        };
    };
    read: {
        input: {
            accountId: string;
            metric: string;
            after: number;
            limit: number;
        };
        output: {
            records: CloudRecord[];
            after: number;
        };
    };
    nextDue: {
        input: {
            nowMs: number;
            providers: readonly string[];
        };
        output: number | null;
    };
    stats: {
        input: Record<string, never>;
        output: {
            accounts: number;
            jobs: number;
            records: number;
            events: number;
            leases: number;
        };
    };
    status: {
        input: {
            accountId: string;
        };
        output: {
            metric: string;
            state: string;
            dueAtMs: number;
            attempts: number;
            code: string | null;
        }[];
    };
}
export interface CloudStore {
    invoke<K extends keyof CloudStoreOperations>(operation: K, input: CloudStoreOperations[K]['input']): Promise<CloudStoreOperations[K]['output']>;
}
export interface CloudEngineOptions {
    readonly providers: readonly CloudProvider[];
    readonly store: CloudStore;
    /** Required policy, called at link, caller operations and scheduled reads/commit. Throw to deny. */
    readonly authorize: (request: CloudAuthorization) => void | Promise<void>;
    readonly fetch?: typeof fetch;
    readonly clock?: () => number;
    readonly random?: () => number;
    readonly maxConcurrency?: number;
    readonly jobTimeoutMs?: number;
    readonly maxRequestsPerJob?: number;
    readonly maxRecordsPerPage?: number;
    readonly maxResponseBytes?: number;
    /** Receives sanitized codes/IDs only; never provider errors, bodies or credentials. */
    readonly onEvent?: (event: {
        readonly type: string;
        readonly accountId?: string;
        readonly providerId?: string;
        readonly metric?: string;
        readonly code?: string;
        readonly upstreamStatus?: number;
    }) => void;
}
