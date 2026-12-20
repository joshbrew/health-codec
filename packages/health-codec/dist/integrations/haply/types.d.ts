import type { HaplyJson, HaplyWsInitialInventoryPayload, HaplyWsStateUpdatePayload, HaplyHttpOperation, HaplyHttpSuccessTypes } from './native-types.js';
export * from './native-types.js';
/** Limits cover one complete message. No implicit accumulation,transport,worker or timer. */
export interface HaplyDecodeOptions {
    /** UTF-8 wire bytes,default1MiB;1..16MiB. */ readonly maxBytes?: number;
    /** Parsed/copied values including object keys,default65,536;1..1,048,576. */ readonly maxValues?: number;
    /** JSON nesting,default32;1..128. */ readonly maxDepth?: number;
    /** Structural validation work,default1,048,576;1..16,777,216. */ readonly maxValidationSteps?: number;
}
export type HaplyFrameKind = 'inventory' | 'update';
export interface HaplyRawMessage {
    /** Owned exact input UTF-8 bytes. */ readonly bytes: Uint8Array;
    /** Original spelling,whitespace and unknown native fields survive. */ readonly text: string;
    /** Same parsed tree as packet,with an open JSON shape for unlisted native fields. */ readonly packet: HaplyJson;
}
export interface HaplyFrame<K extends HaplyFrameKind = HaplyFrameKind> {
    readonly kind: K;
    readonly packet: K extends 'inventory' ? HaplyWsInitialInventoryPayload : HaplyWsStateUpdatePayload;
    readonly raw: HaplyRawMessage;
}
/** Monitoring channel is service-wide;events are not automatically attributable to one participant. */
export interface HaplyEventPacket {
    readonly name: string;
    readonly category: 'device' | 'session' | 'system' | (string & {});
    readonly level: 'info' | 'notice' | 'warning' | 'error' | 'critical' | 'panic' | (string & {});
    readonly data: Readonly<Record<string, HaplyJson>>;
    readonly message: string;
}
export interface HaplyEvent {
    readonly packet: HaplyEventPacket;
    readonly raw: HaplyRawMessage;
}
/** Explicit exact-ID monitoring trigger. This is not a zero-force/control command. */
export interface HaplyProbeSelection {
    readonly family: 'inverse3' | 'verse_grip' | 'wireless_verse_grip';
    readonly deviceId: string;
}
export interface HaplyPreparedHttpRequest<O extends HaplyHttpOperation = HaplyHttpOperation> {
    readonly operation: O;
    readonly method: string;
    /** Relative path only;the application separately chooses and authorizes its endpoint. */ readonly path: string;
    readonly body?: string;
    readonly mutates: boolean;
    /** True for vendor compatibility routes;no library aliases are added. */ readonly deprecated: boolean;
}
export interface HaplyHttpErrorPacket {
    readonly ok: false;
    readonly error: string;
}
/** kind describes HTTP status,not native packet.ok or a physical execution acknowledgement. */
export type HaplyHttpReply<O extends HaplyHttpOperation = HaplyHttpOperation> = {
    readonly operation: O;
    readonly status: number;
    readonly raw: HaplyRawMessage;
} & ({
    readonly kind: 'success';
    readonly packet: HaplyHttpSuccessTypes[O];
} | {
    readonly kind: 'http-error';
    readonly packet: HaplyHttpErrorPacket;
});
