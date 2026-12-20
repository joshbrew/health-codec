/** Trusted test-only mapping stalls outer RPC requests without adding native readers or changing the MANUS adapter. */
export async function createDevices(context) {
  const source = new URL(import.meta.url).searchParams.get("source"),
    module = await import(source),
    entries = await module.createDevices(context);
  const entry = entries.hands;
  return {
    hands: {
      ...entry,
      mapRead: async (_metric, request) => {
        if (request?.stall) await new Promise(() => {});
        return undefined;
      },
    },
  };
}
