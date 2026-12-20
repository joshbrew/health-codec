import type { AirthingsPublisherKind, AirthingsPublisherMessage, AirthingsDecodedPush, AirthingsWebhookEnvelope } from "./push-types.js";
export declare function pushObject(v: unknown): Record<string, unknown>;
export declare function pushText(v: unknown, max?: number): string;
export declare function pushArray(v: unknown, max?: number): unknown[];
/**64KiB,4096 nodes,16 nested levels;one owned byte copy and standard JSON parse. Unknown fields are preserved. */
export declare function parseAirthingsPush(input: Uint8Array): AirthingsDecodedPush<Record<string, unknown>>;
/** Current MQTT Publisher sample/metadata contract;the retired broker format is not inferred. */
export declare function decodeAirthingsPublisher<const K extends AirthingsPublisherKind>(kind: K, input: Uint8Array): AirthingsDecodedPush<AirthingsPublisherMessage<K>>;
/** All seven current webhook event types. Sender text clocks/specVersion and original bytes stay native. */
export declare function decodeAirthingsWebhook(input: Uint8Array): AirthingsDecodedPush<AirthingsWebhookEnvelope>;
/** Stable fingerprint input;array order and every native extension survive,object key order/JSON whitespace do not define delivery identity. */
export declare function canonicalAirthingsPush(value: unknown): string;
