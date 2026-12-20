// src/integrations/ihealth/device.ts
import { defineHealthDevice, healthReading } from "../../api/index.js";
import { configured } from "../../api/configured.js";
function iHealthDevice(client) {
  return defineHealthDevice({
    ...configured("ihealth", client),
    /** Next selected BP page;HP/LP/HR,arrhythmia/source/time metadata stay native. BPUnit remains on raw. */
    async getBloodPressure(q = {}) {
      const p = await client.measurements("bloodPressure", q);
      return healthReading(p.records, p.raw);
    },
    /** Native weight and composition fields,including vendor's MuscaleValue spelling;units on raw. */
    async getWeight(q = {}) {
      const p = await client.measurements("weight", q);
      return healthReading(p.records, p.raw);
    },
    async getGlucose(q = {}) {
      const p = await client.measurements("glucose", q);
      return healthReading(p.records, p.raw);
    },
    async getOxygenSaturation(q = {}) {
      const p = await client.measurements("oxygenSaturation", q);
      return healthReading(p.records, p.raw);
    },
    async getActivity(q = {}) {
      const p = await client.measurements("activity", q);
      return healthReading(p.records, p.raw);
    },
    /** Source sleep summary;Awaken/FallSleep/HoursSlept fields are not relabeled as inferred stages. */
    async getSleep(q = {}) {
      const p = await client.measurements("sleep", q);
      return healthReading(p.records, p.raw);
    },
    async getNutrition(q = {}) {
      const p = await client.measurements("food", q);
      return healthReading(p.records, p.raw);
    },
    async getTemperature(q = {}) {
      const p = await client.measurements("temperature", q);
      return healthReading(p.records, p.raw);
    },
    async getHeartRate(q = {}) {
      const p = await client.measurements("heartRate", q);
      return healthReading(p.records, p.raw);
    },
    async getProfile(q = {}) {
      const p = await client.profile(q);
      return healthReading(p, p);
    }
  });
}
export {
  iHealthDevice
};
