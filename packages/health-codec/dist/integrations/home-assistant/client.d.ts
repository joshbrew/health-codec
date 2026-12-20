import type { HomeAssistantCallbacks, HomeAssistantConnection, HomeAssistantOptions, HomeAssistantSocket } from "./types.js";
/** Accept an HA base URL or its exact WebSocket endpoint. Plaintext is an explicit local-network choice. */
export declare function homeAssistantUrl(input: string, allowInsecureLocal?: boolean): string;
export declare function homeAssistantOptions<S extends HomeAssistantSocket>(input: HomeAssistantOptions<S>): HomeAssistantOptions<S>;
/** Owned, filtered native subscription. Construction/import is inert; no SDK, poller, retry or background heartbeat is installed. */
export declare function connectHomeAssistant<S extends HomeAssistantSocket = HomeAssistantSocket>(input: HomeAssistantOptions<S>, hooks?: HomeAssistantCallbacks): Promise<HomeAssistantConnection<S>>;
