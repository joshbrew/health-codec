export interface HuaweiNotificationTuple {
    readonly openId: string;
    readonly eventType: string;
    readonly eventTime: number;
}
export declare function hwBase64(value: string, max?: number): Uint8Array;
/** Huawei signs ONLY openId_eventType_eventTime. Unsigned metadata, subscription IDs, object IDs and deletion claims must never become trusted data. This returns only the signed tuple for host-authorized reconciliation. */
export declare function createHuaweiNotificationVerifier(options: {
    readonly secretBase64: string;
    readonly allowedEventTypes: readonly string[];
    readonly maxAgeMs?: number;
    readonly futureSkewMs?: number;
}): (input: {
    readonly body: Uint8Array;
    readonly signatureBase64: string;
    readonly nowMs: number;
}) => Promise<HuaweiNotificationTuple>;
