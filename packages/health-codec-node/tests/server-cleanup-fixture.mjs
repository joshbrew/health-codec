import { pullDevice } from "health-codec/api/local";
export function createDevices() {
  const q = new URL(import.meta.url).searchParams,
    delay = Number(q.get("delay") ?? 0),
    forced = q.get("forced") === "true",
    portClosed = q.get("portClosed") !== "false";
  return {
    sensor: {
      setup: {},
      device: pullDevice({
        id: "cleanup-fixture",
        transport: "native",
        connect: () => {
          let closed = false;
          return {
            get closed() {
              return closed;
            },
            read: async () => ({ native: true }),
            close: async () => {
              await new Promise((resolve) => setTimeout(resolve, delay));
              closed = true;
              return { forced, portClosed };
            },
          };
        },
        routes: { activity: { read: (c) => c.read(), select: (r) => r } },
      }),
    },
  };
}
