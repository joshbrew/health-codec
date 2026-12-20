// src/integrations/omron/device.ts
import { defineHealthDevice, healthReading } from "../../api/index.js";
import { configured } from "../../api/configured.js";
function omronUsDevice(client) {
  return defineHealthDevice({
    ...configured("omron-us", client),
    /** Read one BP page,including native AFib flags/zero values and full raw envelope. Native pagination is on .api.pages(). */
    async getBloodPressure(q = {}) {
      const p = await client.measurements({ ...q, type: "bloodpressure" });
      return healthReading(p.records, p.raw);
    },
    /** Read daily aggregates with optional hourly buckets. Reconcile replacement uploads by native ID;source time/units remain unchanged. */
    async getActivity(q = {}) {
      const p = await client.measurements({ ...q, type: "activity" });
      return healthReading(p.records, p.raw);
    },
    /** Read native weight/body-composition values,including provider negative sentinels,with the original envelope on raw. */
    async getWeight(q = {}) {
      const p = await client.measurements({ ...q, type: "weight" });
      return healthReading(p.records, p.raw);
    }
  });
}
export {
  omronUsDevice
};
