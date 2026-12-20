import { espPayload, espVectors } from "./esphome-web-fixture.mjs";
export const eventEntities = {
  heartRate: { domain: "sensor", name: "Pulse & 温度", device: "Bed #1" },
  activity: { domain: "binary_sensor", name: "Movement" },
  sleep: { domain: "text_sensor", name: "Sleep" },
};
export const configuration = {
  title: "Test node",
  comment: "protocol fixture",
  ota: false,
  log: true,
  lang: "en",
  uptime: 0,
};
export const frame = (event, data, extra = "") =>
  `${extra}event: ${event}\ndata: ${typeof data === "string" ? data : JSON.stringify(data)}\n\n`;
export function eventFixture(overrides = {}) {
  let controller,
    cancelled = 0;
  const calls = [],
    errors = [],
    body = new ReadableStream({
      start(c) {
        controller = c;
        c.enqueue(
          new TextEncoder().encode(
            frame("ping", configuration, "id: 0\nretry: 30000\n"),
          ),
        );
      },
      cancel() {
        cancelled++;
      },
    });
  const fetch = Object.assign(
    async (url, init) => {
      calls.push({ url, init });
      return new Response(body, {
        headers: { "content-type": "text/event-stream" },
      });
    },
    { hostTool: () => 42 },
  );
  return {
    options: {
      url: "https://node.example/node",
      targetUserId: "participant",
      connectionId: "esp-stream",
      fetch,
      clock: () => 0,
      operationTimeoutMs: 100,
      closeTimeoutMs: 30,
      ...overrides,
    },
    calls,
    errors,
    get cancelled() {
      return cancelled;
    },
    send(event, data, extra) {
      controller.enqueue(new TextEncoder().encode(frame(event, data, extra)));
    },
    bytes(bytes) {
      controller.enqueue(bytes);
    },
    end() {
      controller.close();
    },
    hooks: { fail: (e) => errors.push(e) },
  };
}
export { espPayload };
export const allEventEntities = Object.fromEntries(
  Object.keys(espVectors).map((domain) => [domain, { domain, name: "Value" }]),
);
/** Test protocol peer only;timed updates keep an SSE response open until its owner cancels. */
export function eventPeerStream() {
  let timers = [];
  return new ReadableStream({
    start(c) {
      const send = (event, data, extra) =>
        c.enqueue(new TextEncoder().encode(frame(event, data, extra)));
      send("ping", configuration, "id: 0\nretry: 30000\n");
      timers.push(
        setTimeout(() => {
          for (const spec of Object.values(allEventEntities))
            send("state", espPayload(spec));
        }, 10),
        setTimeout(() => {
          send(
            "state",
            { id: "sensor/Value", state: "NA", value: null },
            "id: 0\n",
          );
          send("ping", { uptime: 0 });
          send("sorting_group", { name: "Vitals", sorting_weight: 0 });
          send("log", "\u001b[32mnative log");
        }, 60),
      );
    },
    cancel() {
      for (const t of timers) clearTimeout(t);
      timers = [];
    },
  });
}
