import { readFile } from "node:fs/promises";
export const wire = JSON.parse(
  await readFile(
    new URL("./fixtures/android-health-mainstays.json", import.meta.url),
    "utf8",
  ),
);
export function samsungFixture() {
  const calls = [],
    metrics = wire.pages.map((p) => p.metric),
    provider = "health-connect";
  const access = async (q) => ({
    provider,
    readAccess: Object.fromEntries(q.metrics.map((m) => [m, "granted"])),
  });
  const bridge = {
    availability: async (q) => {
      calls.push(["availability", q]);
      return {
        provider,
        platform: "android",
        availability: "available",
        metrics,
        originFiltering: {
          version: 1,
          appIds: true,
          history: true,
          changes: true,
        },
      };
    },
    readAccess: async (q) => {
      calls.push(["access", q]);
      return access(q);
    },
    requestReadAccess: async (q) => {
      calls.push(["prompt", q]);
      return { ...(await access(q)), promptCompleted: true };
    },
    readHistory: async (q) => {
      calls.push(["history", q]);
      return {
        ...wire.pages.find((p) => p.metric === q.metric).page,
        originAppIds: q.originAppIds,
      };
    },
    beginChanges: async (q) => ({
      provider,
      originAppIds: q.originAppIds,
      token: "scoped-changes",
    }),
    readChanges: async (q) => ({
      provider,
      originAppIds: q.originAppIds,
      changes: [{ type: "delete", id: "native-record" }],
      hasMore: false,
      nextToken: "next",
    }),
    cancel: async (q) => {
      calls.push(["cancel", q]);
    },
  };
  return {
    calls,
    bridge,
    options: {
      bridge,
      targetUserId: "owner",
      connectionId: "sync",
      deviceId: "phone-store",
      originAppIds: ["org.healthcodec.fixtures"],
    },
  };
}
