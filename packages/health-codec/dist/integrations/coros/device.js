// src/integrations/coros/device.ts
import { defineHealthDevice, healthReady, healthReading } from "../../api/index.js";
function corosDevice(client) {
  return defineHealthDevice({
    id: "coros",
    transport: "cloud",
    api: client,
    setup: () => healthReady(client),
    disconnect: () => client.close(),
    getSleep: async (input = {}, ctx) => healthReading(await client.tools.querySleepOverview(input, { signal: ctx.signal })),
    getHrv: async (input = {}, ctx) => healthReading(
      await client.tools.querySleepHrv(
        { startDate: "", endDate: "", days: 7, ...input },
        { signal: ctx.signal }
      )
    ),
    getHeartRate: async (input = {}, ctx) => {
      const { kind = "average", ...query } = input;
      if (kind !== "average" && kind !== "resting") throw new TypeError("Unsupported heart-rate mode");
      if (kind === "resting" && (query.startDate !== void 0 || query.endDate !== void 0))
        throw new TypeError("Resting HR accepts only a recent-days query");
      return healthReading(
        await (kind === "resting" ? client.tools.queryRestingHeartRate({ days: query.days }, { signal: ctx.signal }) : client.tools.queryAvgHeartRate(query, { signal: ctx.signal }))
      );
    },
    getActivity: async (input = {}, ctx) => healthReading(
      await client.tools.querySportRecords(
        {
          startDate: "",
          endDate: "",
          sportTypeCodes: [65535],
          minDistanceKm: 0,
          maxDistanceKm: 0,
          minDurationMinutes: 0,
          maxDurationMinutes: 0,
          maxAveragePace: "",
          locationKeyword: "",
          limit: 20,
          ...input
        },
        { signal: ctx.signal }
      )
    ),
    getProfile: async (_input, ctx) => healthReading(await client.tools.queryUserInfo({}, { signal: ctx.signal })),
    getDevices: async (_input, ctx) => healthReading(await client.tools.queryDevices({}, { signal: ctx.signal }))
  });
}
export {
  corosDevice
};
