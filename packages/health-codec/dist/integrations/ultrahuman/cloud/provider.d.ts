import type { CloudContext, CloudProvider } from '../../../cloud/types.js';
import type { UltrahumanOAuthScope } from './client.js';
/** Convert an instant to a caller-selected IANA calendar. This does not assign UTC acquisition times to source records. */
export declare function ultrahumanCalendarDate(timeZone: string, nowMs: number): string;
export interface UltrahumanProviderOptions {
    readonly id?: string;
    readonly authentication: {
        readonly kind: 'personal-token';
        readonly targetEmail?: string;
    } | {
        readonly kind: 'oauth2';
        readonly clientId: string;
        readonly clientSecret: string;
        readonly redirectUri: string;
        readonly scopes: readonly UltrahumanOAuthScope[];
    };
    /** Public personal routes have no identity endpoint and OAuth user_info has no public field contract. This trusted host hook must verify credential-to-consenting-subject binding; never just echo target.providerUserId. */
    readonly verifyIdentity: (context: CloudContext) => Promise<string>;
    /** Required per-account calendar policy, e.g. now=>ultrahumanCalendarDate(knownUserTimeZone,now.nowMs). Upstream uses the user's latest timezone. */
    readonly calendarDate: (context: CloudContext) => string;
    readonly historyStartDate?: string;
    readonly overlapDays?: number;
    readonly minimumSyncIntervalMs?: number;
    readonly maxDaysPerCycle?: number;
}
/** Scheduled bounded daily snapshots through the existing owner-authorized encrypted engine. Other personal routes are explicit reads, not fabricated complete archives. */
export declare function createUltrahumanProvider(options: UltrahumanProviderOptions): CloudProvider;
