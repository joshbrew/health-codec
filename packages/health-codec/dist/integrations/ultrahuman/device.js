// src/integrations/ultrahuman/device.ts
import { defineHealthDevice, healthReading } from "../../api/index.js";
import { configured } from "../../api/configured.js";

// src/cloud/helpers.ts
var errorCodes = /* @__PURE__ */ new Set(["invalid-input", "forbidden", "unauthorized", "reauthorization-required", "rate-limited", "transient", "provider-error", "protocol", "deadline", "closed", "stale", "capacity", "store"]);
var CloudError = class extends Error {
  code;
  retryAtMs;
  upstreamStatus;
  constructor(code, retryAtMs, upstreamStatus) {
    const safe = errorCodes.has(code) ? code : "provider-error";
    super(`Cloud operation failed: ${safe}`);
    this.name = "CloudError";
    this.code = safe;
    if (Number.isSafeInteger(retryAtMs) && retryAtMs >= 0) this.retryAtMs = retryAtMs;
    if (Number.isSafeInteger(upstreamStatus) && upstreamStatus >= 0 && upstreamStatus <= 1e6) this.upstreamStatus = upstreamStatus;
  }
};

// src/integrations/ultrahuman/cloud/client.ts
var ultrahumanOAuthScopes = Object.freeze(["profile", "ring_data", "cgm_data"]);
var ultrahumanHomeMetrics = Object.freeze([
  "hcho",
  "co",
  "co2",
  "pm1",
  "pm10",
  "pm25",
  "voc",
  "temp",
  "humidity",
  "noise",
  "mic",
  "uva",
  "uvb",
  "uvc",
  "red",
  "green",
  "blue",
  "ir",
  "aqi"
]);
function selectUltrahumanMetrics(raw, types) {
  if (!Array.isArray(types) || !types.length || new Set(types).size !== types.length)
    throw new CloudError("invalid-input");
  const selected = new Set(types), days = /* @__PURE__ */ Object.create(null);
  for (const [date, rows] of Object.entries(raw.data.metrics))
    days[date] = rows.filter((r) => selected.has(r.type));
  return { types: Object.freeze([...types]), days };
}

// src/integrations/ultrahuman/device.ts
function ultrahumanDevice(client) {
  const read = async (input, types) => {
    const raw = await client.daily(input);
    return healthReading(selectUltrahumanMetrics(raw, types), raw);
  };
  return defineHealthDevice({
    ...configured("ultrahuman", client),
    getSleep: (input) => read(input, [
      "sleep",
      "sleep_score",
      "total_sleep",
      "sleep_efficiency",
      "time_in_bed",
      "rem_sleep",
      "deep_sleep",
      "light_sleep",
      "restorative_sleep",
      "full_sleep_cycles",
      "tosses_and_turns"
    ]),
    getHeartRate: (input) => read(input, ["hr", "night_rhr", "sleep_rhr"]),
    getHrv: (input) => read(input, ["hrv", "avg_sleep_hrv"]),
    getSteps: (input) => read(input, ["steps"]),
    getActivity: (input) => read(input, ["motion", "active_minutes", "movement_index", "vo2_max"]),
    getTemperature: (input) => read(input, ["temp", "temperature_deviation", "average_body_temperature"]),
    getGlucose: (input) => read(input, [
      "glucose",
      "average_glucose",
      "glucose_variability",
      "metabolic_score",
      "hba1c",
      "time_in_target"
    ]),
    getOxygenSaturation: (input) => read(input, ["spo2"]),
    /** Native PPG recording/session list, not a live waveform. Download and incremental parsing are explicit native tools. */
    getPpg: async (input = {}) => healthReading(await client.ppgRecordings(input))
  });
}
export {
  ultrahumanDevice
};
