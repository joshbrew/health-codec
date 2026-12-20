import type { AirthingsConsumerPage } from './consumer.js';
import type { AirthingsBusinessOperations } from './business-types.js';
import type { AirthingsBusinessFeed } from './provider.js';
/** Original native page with explicit request/source labels. Snapshot identity is content-based;host receipt is never substituted for a device clock. */
export interface AirthingsConsumerArchive {
    readonly mode: 'consumer';
    readonly accountId: string;
    readonly unit: 'metric' | 'imperial';
    readonly pageNumber: number;
    readonly serialNumbers: readonly string[];
    readonly response: AirthingsConsumerPage;
}
export interface AirthingsBusinessArchive<C extends AirthingsBusinessFeed['collection'] = AirthingsBusinessFeed['collection']> {
    readonly mode: 'business';
    readonly accountId: string;
    readonly serialNumber: string;
    readonly collection: C;
    readonly requestedStartMs?: number;
    readonly requestedEndMs?: number;
    readonly response: AirthingsBusinessOperations[C]['result'];
}
