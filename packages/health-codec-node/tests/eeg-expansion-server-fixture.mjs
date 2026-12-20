import { brainFlowProfileDevice } from "health-codec-node/profiles";
import { ids, source, fakeSession } from "./fixtures/eeg-expansion.mjs";
export function createDevices() {
  return Object.fromEntries(
    ids.map((id) => {
      const f = fakeSession(id);
      return [
        id,
        {
          device: brainFlowProfileDevice(id, {
            createSession: f.createSession,
          }),
          setup: {
            libraryPath: "synthetic-only",
            source,
            ...(id === "biolistener"
              ? {
                  allowDiscovery: true,
                  params: { ip_address: "127.0.0.1", ip_port: 12345 },
                }
              : { params: { serial_port: "synthetic-only" } }),
          },
        },
      ];
    }),
  );
}
