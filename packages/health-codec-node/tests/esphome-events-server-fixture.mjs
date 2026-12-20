import { esphomeEventDevice } from "health-codec/local/esphome/events";
import {
  allEventEntities,
  eventPeerStream,
} from "../../health-codec/tests/esphome-events-fixture.mjs";
export function createDevices() {
  return {
    node: {
      setup: {},
      device: esphomeEventDevice(
        {
          heartRate: allEventEntities.sensor,
          sleep: allEventEntities.text_sensor,
        },
        {
          url: "https://node.example",
          targetUserId: "participant",
          connectionId: "server-stream",
          fetch: async () =>
            new Response(eventPeerStream(), {
              headers: { "content-type": "text/event-stream" },
            }),
        },
      ),
    },
  };
}
