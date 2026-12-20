/** Optional native HTTP/current/history/logbook and explicit auth grants. No WebSocket client,callback bridge,SDK,server or poller is imported. */
export { createHomeAssistantRestClient } from "../../integrations/home-assistant/rest-client.js";
export { createHomeAssistantAuthClient } from "../../integrations/home-assistant/rest-auth.js";
export { homeAssistantRestDevice } from "../../integrations/home-assistant/rest-device.js";
export type * from "../../integrations/home-assistant/rest-device.js";
export { HomeAssistantRestError } from "../../integrations/home-assistant/rest-types.js";
export type * from "../../integrations/home-assistant/rest-types.js";
