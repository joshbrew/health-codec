import type { HomeAssistantAuthClient, HomeAssistantHttpOptions } from "./rest-types.js";
/** Native,explicit HA grants. No SDK,browser navigation,credential persistence,automatic renewal or login UI is installed. */
export declare function createHomeAssistantAuthClient<F extends typeof fetch = typeof fetch>(options: HomeAssistantHttpOptions<F>): HomeAssistantAuthClient<F>;
