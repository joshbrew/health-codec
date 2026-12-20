import type { HuaweiClientOptions } from "./client.js";
import type { HuaweiEventType } from "./models.js";
import type { HuaweiSubscriptionResult } from "./requests.js";
import type { CloudResponse } from "../../../cloud/types.js";
/** Explicit enterprise subscription lifecycle, separate from the read client. Requires vendor registration, a verified callback, user consent and matching approved scopes. It never writes health measurements. */
export declare function createHuaweiSubscriptions(options: HuaweiClientOptions): Readonly<{
    register(input: {
        readonly subscriberId: string;
        readonly eventTypes: readonly HuaweiEventType[];
    }): Promise<CloudResponse<HuaweiSubscriptionResult>>;
    remove(subscriptionId: string): Promise<CloudResponse<import("../../../cloud/types.js").Json>>;
}>;
