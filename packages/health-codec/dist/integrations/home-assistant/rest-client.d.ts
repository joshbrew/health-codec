import type { HomeAssistantRestOptions, HomeAssistantRestClient } from "./rest-types.js";
/** Selected REST reads,independent of WebSocket. No request,poller,backend,cache or token refresh starts at construction. */
export declare function createHomeAssistantRestClient<F extends typeof fetch = typeof fetch>(input: HomeAssistantRestOptions<F>): HomeAssistantRestClient<F>;
