// src/integrations/coros/cloud/client.ts
import { CloudError, parseCloudJson, pkceChallenge } from "./helpers.js";

// src/integrations/coros/cloud/tools.ts
var corosReadTools = {
  querySportRecords: {
    description: "Find activities by date, sport, distance, duration, average pace, and location for detail queries, segment analysis, or FIT downloads.",
    properties: {
      startDate: {
        kind: "string",
        description: 'Start date in yyyyMMdd format; pass "" to use six days before the end date.'
      },
      endDate: {
        kind: "string",
        description: 'End date in yyyyMMdd format; pass "" to use today in the COROS account timezone.'
      },
      sportTypeCodes: {
        kind: "integer[]",
        description: "List of activity sport codes; pass [65535] to include all sports."
      },
      minDistanceKm: {
        kind: "number",
        description: "Minimum distance in km; pass 0 to disable this filter."
      },
      maxDistanceKm: {
        kind: "number",
        description: "Maximum distance in km; pass 0 to disable this filter."
      },
      minDurationMinutes: {
        kind: "integer",
        description: "Minimum duration in minutes; pass 0 to disable this filter."
      },
      maxDurationMinutes: {
        kind: "integer",
        description: "Maximum duration in minutes; pass 0 to disable this filter."
      },
      maxAveragePace: {
        kind: "string",
        description: 'Maximum average pace, such as 5:30 for 5 minutes 30 seconds/km; pass "" to disable this filter.'
      },
      locationKeyword: {
        kind: "string",
        description: 'Location keyword; pass "" to disable this filter.'
      },
      limit: {
        kind: "integer",
        description: "Maximum records to return; use 20 when no count is specified."
      }
    },
    required: [
      "startDate",
      "endDate",
      "sportTypeCodes",
      "minDistanceKm",
      "maxDistanceKm",
      "minDurationMinutes",
      "maxDurationMinutes",
      "maxAveragePace",
      "locationKeyword",
      "limit"
    ],
    exports: false
  },
  getActivityDetail: {
    description: "View detailed data for one completed activity.",
    properties: {
      labelId: {
        kind: "string",
        description: "Activity identifier obtained from the activity list."
      },
      sportType: {
        kind: "integer",
        description: "Sport code for that activity; use the value returned with the activity."
      }
    },
    required: ["labelId", "sportType"],
    exports: false
  },
  analyzeActivityDetail: {
    description: "Summarize the main metrics of one activity in English, with a conclusion, key findings, and a recommendation.",
    properties: {
      labelId: {
        kind: "string",
        description: "Activity identifier obtained from the activity list."
      },
      sportType: {
        kind: "integer",
        description: "Sport code for that activity; use the value returned with the activity."
      },
      focus: {
        kind: "string",
        description: 'Summary focus: pace/speed keywords or heart rate/hr keywords, case-insensitive. Pass "" when no focus is specified.'
      }
    },
    required: ["labelId", "sportType", "focus"],
    exports: false
  },
  queryActivityLapData: {
    description: "Query the recorded laps or segments of an activity.",
    properties: {
      labelId: {
        kind: "string",
        description: "Activity identifier obtained from the activity list."
      },
      sportType: {
        kind: "integer",
        description: "Sport code for that activity; use the value returned with the activity."
      }
    },
    required: ["labelId", "sportType"],
    exports: false
  },
  queryCustomActivityLapData: {
    description: "Query data for a selected time window within one activity, such as the last five minutes.",
    properties: {
      labelId: {
        kind: "string",
        description: "Activity identifier obtained from the activity list."
      },
      sportType: {
        kind: "integer",
        description: "Sport code for that activity; use the value returned with the activity."
      },
      startTimestamp: {
        kind: "integer",
        description: "Start of the selected window as a Unix timestamp in seconds."
      },
      endTimestamp: {
        kind: "integer",
        description: "End of the selected window as a Unix timestamp in seconds."
      }
    },
    required: ["labelId", "sportType", "startTimestamp", "endTimestamp"],
    exports: false
  },
  downloadActivityFitFiles: {
    description: "Download FIT files for one or more activities for analysis in clients that can receive and parse files.",
    properties: {
      labelId: {
        kind: "string",
        description: "Activity identifier for a single-activity query."
      },
      sportType: {
        kind: "integer",
        description: "Activity sport code; required when labelId is supplied."
      },
      startDate: {
        kind: "string",
        description: "Start date in yyyyMMdd format for a date-range query; defaults to today in the COROS account timezone."
      },
      endDate: {
        kind: "string",
        description: "End date in yyyyMMdd format; defaults to startDate."
      },
      limit: {
        kind: "integer",
        description: "Maximum files per call; defaults to 5, with a maximum of 10."
      }
    },
    required: [],
    exports: true
  },
  queryActivityFitFileDownloadUrls: {
    description: "Get original FIT file download links when the client cannot receive FIT files directly.",
    properties: {
      labelId: {
        kind: "string",
        description: "Activity identifier for a single-activity query."
      },
      sportType: {
        kind: "integer",
        description: "Activity sport code; required when labelId is supplied."
      },
      startDate: {
        kind: "string",
        description: "Start date in yyyyMMdd format for a date-range query; defaults to today in the COROS account timezone."
      },
      endDate: {
        kind: "string",
        description: "End date in yyyyMMdd format; defaults to startDate."
      },
      limit: {
        kind: "integer",
        description: "Maximum files per call; defaults to 5, with a maximum of 10."
      }
    },
    required: [],
    exports: true
  },
  queryDailyHealthData: {
    description: "Query overall daily health data for recent days.",
    properties: {
      days: {
        kind: "integer",
        description: "Number of recent days to query; defaults to 7."
      }
    },
    required: [],
    exports: false
  },
  querySleepOverview: {
    description: "Query sleep scores, main sleep, and naps.",
    properties: {
      startDate: {
        kind: "string",
        description: "Start date in yyyyMMdd format; when only endDate is supplied, query that date."
      },
      endDate: {
        kind: "string",
        description: "End date in yyyyMMdd format; defaults to startDate. If both dates are omitted, use days."
      },
      days: {
        kind: "integer",
        description: "Number of recent days to query; defaults to 7."
      }
    },
    required: [],
    exports: false
  },
  querySleepHrv: {
    description: "View heart rate variability (HRV) during sleep and its COROS assessment.",
    properties: {
      startDate: {
        kind: "string",
        description: 'Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days.'
      },
      endDate: {
        kind: "string",
        description: 'End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days.'
      },
      days: {
        kind: "integer",
        description: "Number of recent days, up to 7; use 7 when no count is specified. Still required, but ignored when dates are specified."
      }
    },
    required: ["startDate", "endDate", "days"],
    exports: false
  },
  queryAvgHeartRate: {
    description: "Query daily average heart rate and trends.",
    properties: {
      startDate: {
        kind: "string",
        description: "Start date in yyyyMMdd format; when only endDate is supplied, query that date."
      },
      endDate: {
        kind: "string",
        description: "End date in yyyyMMdd format; defaults to startDate. If both dates are omitted, use days."
      },
      days: {
        kind: "integer",
        description: "Number of recent days to query; defaults to 7."
      }
    },
    required: [],
    exports: false
  },
  queryRestingHeartRate: {
    description: "Query resting heart rate for recent days.",
    properties: {
      days: {
        kind: "integer",
        description: "Number of recent days to query; defaults to 7."
      }
    },
    required: [],
    exports: false
  },
  queryStressLevel: {
    description: "Query daily average stress trends.",
    properties: {
      days: {
        kind: "integer",
        description: "Number of recent days to query; defaults to 7."
      }
    },
    required: [],
    exports: false
  },
  queryHealthCheckTimeSeries: {
    description: "Find the latest available complete wellness check.",
    properties: {
      startDate: {
        kind: "string",
        description: 'Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days.'
      },
      endDate: {
        kind: "string",
        description: 'End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days.'
      },
      days: {
        kind: "integer",
        description: "Number of recent days, up to 7; use 7 when no count is specified. Still required, but ignored when dates are specified."
      }
    },
    required: ["startDate", "endDate", "days"],
    exports: false
  },
  queryStressTimeSeries: {
    description: "View stress changes over time for the selected dates.",
    properties: {
      startDate: {
        kind: "string",
        description: 'Start date in yyyyMMdd format. Pass "" to query only endDate; pass "" for both dates to query recent days.'
      },
      endDate: {
        kind: "string",
        description: 'End date in yyyyMMdd format. Pass "" to use startDate; if both dates are empty, use days.'
      },
      days: {
        kind: "integer",
        description: "Number of recent days, up to 7; use 1 when no count is specified. Still required, but ignored when dates are specified."
      }
    },
    required: ["startDate", "endDate", "days"],
    exports: false
  },
  queryRecoveryStatus: {
    description: "Query the current recovery level.",
    properties: {},
    required: [],
    exports: false
  },
  queryMenstruationCycles: {
    description: "Query menstrual status, phases, cycle ranges, and notes.",
    properties: {
      startDay: {
        kind: "integer",
        description: "Start date as an integer in yyyyMMdd format; omitted or 0 uses 30 days before today. Dates use the COROS account timezone."
      },
      endDay: {
        kind: "integer",
        description: "End date as an integer in yyyyMMdd format; omitted or 0 uses 365 days after today. Dates use the COROS account timezone."
      }
    },
    required: [],
    exports: false
  },
  queryFitnessAssessmentOverview: {
    description: "View current fitness and running ability assessments.",
    properties: {},
    required: [],
    exports: false
  },
  queryTrainingLoadAssessment: {
    description: "Review whether recent training load is appropriate.",
    properties: {
      days: {
        kind: "integer",
        description: "Number of recent days to query; defaults to 7."
      }
    },
    required: [],
    exports: false
  },
  queryTrainingSchedule: {
    description: "Query workouts scheduled for a day, the current week, or a date range.",
    properties: {
      startDate: {
        kind: "string",
        description: "Start date in yyyyMMdd format. Omitting both dates queries the current Monday\u2013Sunday week."
      },
      endDate: {
        kind: "string",
        description: "End date in yyyyMMdd format. With only startDate, query that day; with only endDate, start from today. Reversed endpoints are swapped."
      }
    },
    required: [],
    exports: false
  },
  queryTrainingPlanLibrary: {
    description: "Find existing training plans by execution status, source, and length.",
    properties: {
      statusList: {
        kind: "integer[]",
        description: "0=not started, 1=in progress, 2=completed; defaults to [1]. Use [0,1,2] for all statuses. An empty array is not allowed."
      },
      planType: {
        kind: "string",
        description: "Source filter: official, custom, or mcp."
      },
      weeks: {
        kind: "integer",
        description: "Plan length filter in weeks."
      },
      cursor: {
        kind: "string",
        description: "Continues to the next page. Omit for the first query; use the previous result for subsequent pages."
      }
    },
    required: [],
    exports: false
  },
  queryTrainingPlanDetails: {
    description: "View the plan summary, all training phases, and workouts within selected dates.",
    properties: {
      planId: {
        kind: "string",
        description: "Plan identifier from the plan list or creation result; pass it as a string."
      },
      startDay: {
        kind: "string",
        description: "Window start date in yyyyMMdd format."
      },
      endDay: {
        kind: "string",
        description: "Window end date in yyyyMMdd format; the window is limited to 28 days."
      }
    },
    required: ["planId"],
    exports: false
  },
  queryWorkoutLibrary: {
    description: "Find workouts saved in the workout library.",
    properties: {
      sportType: {
        kind: "integer",
        description: "Workout sport code: 1=running, 2=cycling, 3=swimming, 4=strength, 5=trail running."
      },
      courseType: {
        kind: "string",
        description: "Source filter: official, custom, or mcp."
      }
    },
    required: [],
    exports: false
  },
  queryWorkoutDetails: {
    description: "View the content of a workout in the library.",
    properties: {
      workoutId: {
        kind: "string",
        description: "Workout identifier from the library or creation result; pass it as a string."
      }
    },
    required: ["workoutId"],
    exports: false
  },
  queryScheduledWorkoutDetails: {
    description: "Read one standalone workout already scheduled on a date.",
    properties: {
      date: {
        kind: "string",
        description: "Workout date located in the calendar, in yyyyMMdd format."
      },
      idInPlan: {
        kind: "string",
        description: "Identifier for the workout on that date, obtained from the calendar or scheduling result; pass it as a string, not a library workout identifier."
      }
    },
    required: ["date", "idInPlan"],
    exports: false
  },
  queryUserInfo: {
    description: "Query the currently authorized account\u2019s profile.",
    properties: {},
    required: [],
    exports: false
  },
  queryDevices: {
    description: "View COROS devices bound to the currently authorized account.",
    properties: {},
    required: [],
    exports: false
  }
};

// src/integrations/coros/cloud/client.ts
var corosIssuers = Object.freeze({
  global: "https://mcp.coros.com",
  cn: "https://mcpcn.coros.com",
  eu: "https://mcpeu.coros.com",
  us: "https://mcpus.coros.com"
});
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
}
function text(v, max = 16384) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x20\x7f]/.test(v))
    throw new CloudError("invalid-input");
  return v;
}
function integer(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new CloudError("invalid-input");
  return v;
}
function date(v, empty = true) {
  const s = typeof v === "number" ? String(v) : v;
  if (empty && s === "") return;
  if (typeof s !== "string" || !/^\d{8}$/.test(s)) throw new CloudError("invalid-input");
  const iso = s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6);
  if (!Number.isFinite(Date.parse(iso)) || new Date(iso).toISOString().slice(0, 10) !== iso)
    throw new CloudError("invalid-input");
}
function argumentsFor(name, input) {
  const spec = corosReadTools[name], args = object(input);
  for (const key of spec.required) if (!Object.hasOwn(args, key)) throw new CloudError("invalid-input");
  for (const [key, value] of Object.entries(args)) {
    const p = spec.properties[key];
    if (!p) throw new CloudError("invalid-input");
    if (p.kind === "string") {
      if (typeof value !== "string" || value.length > 4096 || /[\x00-\x1f\x7f]/.test(value))
        throw new CloudError("invalid-input");
    } else if (p.kind === "integer") integer(value, -Number.MAX_SAFE_INTEGER);
    else if (p.kind === "number" || p.kind === "float" || p.kind === "double") {
      if (typeof value !== "number" || !Number.isFinite(value)) throw new CloudError("invalid-input");
    } else if (p.kind === "boolean") {
      if (typeof value !== "boolean") throw new CloudError("invalid-input");
    } else if (p.kind.endsWith("[]")) {
      if (!Array.isArray(value) || value.length > 1024 || value.some((x) => p.kind === "integer[]" ? !Number.isSafeInteger(x) : typeof x !== "string"))
        throw new CloudError("invalid-input");
    }
    if (/^(startDate|endDate)$/.test(key)) date(value);
    if (/^(startDay|endDay)$/.test(key) && value !== 0) date(value, false);
  }
  if (args.days !== void 0)
    integer(
      args.days,
      1,
      ["querySleepHrv", "queryHealthCheckTimeSeries", "queryStressTimeSeries"].includes(name) ? 7 : 3660
    );
  if (args.limit !== void 0) integer(args.limit, 1, spec.exports ? 10 : 1e3);
  if (spec.exports && args.labelId !== void 0 && args.sportType === void 0)
    throw new CloudError("invalid-input");
  if (name === "queryStressTimeSeries" && args.startDate && args.endDate) {
    const parse = (s) => Date.parse(s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6));
    if (Math.abs(parse(args.endDate) - parse(args.startDate)) > 6 * 864e5)
      throw new CloudError("invalid-input");
  }
  return { ...args };
}
function createCorosClient(options) {
  const rpc = options.rpc, allowFiles = options.allowFiles === true;
  if (!rpc || typeof rpc.request !== "function" || options.allowFiles !== void 0 && typeof options.allowFiles !== "boolean")
    throw new CloudError("invalid-input");
  let closed = false;
  async function call(name, ...args) {
    if (closed || rpc.closed) throw new CloudError("closed");
    if (!Object.hasOwn(corosReadTools, name) || corosReadTools[name].exports && !allowFiles)
      throw new CloudError("forbidden");
    const input = argumentsFor(name, args[0] ?? {}), settings = args[1];
    if (settings?.signal?.aborted) throw new CloudError("closed");
    const result = object(await rpc.request("tools/call", { name, arguments: input }, settings));
    if (settings?.signal?.aborted || closed) throw new CloudError("closed");
    if (!Array.isArray(result.content) || result.content.some((x) => typeof object(x).type !== "string") || result.isError !== void 0 && typeof result.isError !== "boolean" || result.structuredContent !== void 0 && (!result.structuredContent || typeof result.structuredContent !== "object" || Array.isArray(result.structuredContent)))
      throw new CloudError("protocol");
    return result;
  }
  const tools = Object.fromEntries(
    Object.keys(corosReadTools).map((name) => [
      name,
      (...args) => call(name, ...args)
    ])
  );
  return Object.freeze({
    call,
    tools: Object.freeze(tools),
    /** One bounded native page. nextCursor is explicit; no hidden discovery loop, and discovered writes never enter the read allowlist. */
    async listTools(input = {}) {
      if (closed) throw new CloudError("closed");
      const result = object(
        await rpc.request("tools/list", input.cursor ? { cursor: text(input.cursor, 4096) } : {}, {
          signal: input.signal
        })
      );
      if (!Array.isArray(result.tools) || result.tools.length > 512 || result.nextCursor !== void 0 && typeof result.nextCursor !== "string")
        throw new CloudError("protocol");
      return result;
    },
    get closed() {
      return closed || rpc.closed === true;
    },
    async close() {
      if (closed) return;
      closed = true;
      await rpc.close?.();
    }
  });
}
function createCorosHttpTransport(options) {
  const origin = corosIssuers[options.region ?? "global"];
  if (!origin) throw new CloudError("invalid-input");
  const endpoint = origin + "/mcp", fetcher = options.fetch ?? globalThis.fetch, timeout = integer(options.timeoutMs ?? 3e4, 1, 12e4), limit = integer(options.maxResponseBytes ?? 4 * 1024 * 1024, 1, 32 * 1024 * 1024);
  let closed = false, closeStarted = false, busy = false, nextId = 1, session, initialized = false;
  const life = new AbortController();
  const abortLife = () => life.abort();
  options.signal?.addEventListener("abort", abortLife, { once: true });
  if (options.signal?.aborted) life.abort();
  async function responsePayload(response, id, signal) {
    const type = response.headers.get("content-type")?.split(";")[0].trim();
    if (type !== "application/json" && type !== "text/event-stream") throw new CloudError("protocol");
    const advertised = response.headers.get("content-length");
    if (advertised !== null && (!/^\d+$/.test(advertised) || Number(advertised) > limit))
      throw new CloudError("capacity");
    const reader = response.body?.getReader();
    if (!reader) throw new CloudError("protocol");
    let total = 0, buffer = "", dataLines = [];
    const decoder = new TextDecoder("utf-8", { fatal: true });
    const message = (value) => {
      const m = object(value);
      if (m.jsonrpc !== "2.0") throw new CloudError("protocol");
      if (m.id === id) {
        if (m.error !== void 0) throw new CloudError("provider-error");
        if (!Object.hasOwn(m, "result")) throw new CloudError("protocol");
        return { found: true, value: m.result };
      }
      if (m.id !== void 0 || typeof m.method !== "string") throw new CloudError("protocol");
      return { found: false, value: void 0 };
    };
    const line = (value) => {
      if (value.endsWith("\r")) value = value.slice(0, -1);
      if (!value) {
        if (!dataLines.length) return;
        const payload = dataLines.join("\n");
        dataLines = [];
        return message(parseCloudJson(payload, "lossless-integers"));
      }
      if (value.startsWith("data:")) dataLines.push(value.slice(5).replace(/^ /, ""));
    };
    try {
      for (; ; ) {
        if (signal.aborted) throw new CloudError("closed");
        const part = await reader.read();
        if (part.done) break;
        if ((total += part.value.length) > limit) throw new CloudError("capacity");
        buffer += decoder.decode(part.value, { stream: true });
        if (type === "text/event-stream") {
          let newline;
          while ((newline = buffer.indexOf("\n")) >= 0) {
            const result = line(buffer.slice(0, newline));
            buffer = buffer.slice(newline + 1);
            if (result?.found) return result.value;
          }
        }
      }
      buffer += decoder.decode();
      if (type === "application/json") {
        const result = message(parseCloudJson(buffer, "lossless-integers"));
        if (result.found) return result.value;
      } else {
        if (buffer) line(buffer);
        const result = line("");
        if (result?.found) return result.value;
      }
      throw new CloudError("protocol");
    } finally {
      await reader.cancel().catch(() => {
      });
      reader.releaseLock();
    }
  }
  async function send(method, params, controller, notification = false) {
    if (closed || controller.signal.aborted) throw new CloudError("closed");
    const token = typeof options.accessToken === "function" ? await options.accessToken() : options.accessToken, id = nextId++;
    if (closed || controller.signal.aborted) throw new CloudError("closed");
    const headers = {
      authorization: "Bearer " + text(token, 32768),
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...initialized ? { "mcp-protocol-version": "2025-06-18" } : {},
      ...session ? { "mcp-session-id": session } : {}
    };
    const body = JSON.stringify({ jsonrpc: "2.0", ...notification ? {} : { id }, method, params });
    if (new TextEncoder().encode(body).length > 65536) throw new CloudError("capacity");
    const response = await fetcher(endpoint, {
      method: "POST",
      headers,
      body,
      signal: controller.signal,
      redirect: "error",
      credentials: "omit",
      referrerPolicy: "no-referrer"
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => {
      });
      throw new CloudError(
        response.status === 401 ? "unauthorized" : response.status === 403 ? "forbidden" : response.status === 429 ? "rate-limited" : "provider-error"
      );
    }
    if (method === "initialize") {
      const received = response.headers.get("mcp-session-id");
      if (received) session = text(received, 1024);
    }
    if (notification) {
      await response.body?.cancel().catch(() => {
      });
      if (response.status !== 202 && response.status !== 204) throw new CloudError("protocol");
      return void 0;
    }
    return responsePayload(response, id, controller.signal);
  }
  return Object.freeze({
    get closed() {
      return closed || life.signal.aborted;
    },
    async request(method, params, settings = {}) {
      if (closed || life.signal.aborted) throw new CloudError("closed");
      if (busy) throw new CloudError("capacity");
      if (!["tools/list", "tools/call"].includes(method)) throw new CloudError("forbidden");
      if (method === "tools/call") {
        const name = params.name;
        if (!Object.hasOwn(corosReadTools, name) || corosReadTools[name].exports && options.allowFiles !== true)
          throw new CloudError("forbidden");
        argumentsFor(name, params.arguments);
      }
      busy = true;
      const controller = new AbortController(), abort = () => controller.abort();
      life.signal.addEventListener("abort", abort, { once: true });
      settings.signal?.addEventListener("abort", abort, { once: true });
      if (settings.signal?.aborted) controller.abort();
      const timer = setTimeout(abort, timeout);
      try {
        if (!initialized) {
          const result = object(
            await send(
              "initialize",
              {
                protocolVersion: "2025-06-18",
                capabilities: {},
                clientInfo: { name: "health-codec", version: "0.1.0" }
              },
              controller
            )
          );
          if (result.protocolVersion !== "2025-06-18") throw new CloudError("protocol");
          initialized = true;
          await send("notifications/initialized", {}, controller, true);
        }
        return await send(method, params, controller);
      } catch (error) {
        const aborted = controller.signal.aborted;
        closed = true;
        life.abort();
        throw error instanceof CloudError ? error : new CloudError(aborted ? "closed" : "transient");
      } finally {
        clearTimeout(timer);
        life.signal.removeEventListener("abort", abort);
        settings.signal?.removeEventListener("abort", abort);
        busy = false;
      }
    },
    async close() {
      if (closeStarted) return;
      closeStarted = true;
      closed = true;
      life.abort();
      options.signal?.removeEventListener("abort", abortLife);
      if (session) {
        const controller = new AbortController(), timer = setTimeout(() => controller.abort(), Math.min(timeout, 5e3));
        try {
          const token = typeof options.accessToken === "function" ? await options.accessToken() : options.accessToken;
          const r = await fetcher(endpoint, {
            method: "DELETE",
            headers: {
              authorization: "Bearer " + text(token, 32768),
              "mcp-session-id": session,
              "mcp-protocol-version": "2025-06-18"
            },
            signal: controller.signal,
            redirect: "error",
            credentials: "omit",
            referrerPolicy: "no-referrer"
          });
          await r.body?.cancel().catch(() => {
          });
          if (!r.ok && r.status !== 404 && r.status !== 405) throw new CloudError("provider-error");
        } finally {
          clearTimeout(timer);
        }
      }
    }
  });
}
function createCorosHttpClient(options) {
  return createCorosClient({ rpc: createCorosHttpTransport(options), allowFiles: options.allowFiles });
}
function createCorosOAuth(options) {
  const issuer = corosIssuers[options.region ?? "global"];
  if (!issuer) throw new CloudError("invalid-input");
  const fetcher = options.fetch ?? globalThis.fetch, timeout = integer(options.timeoutMs ?? 3e4, 1, 12e4), max = integer(options.maxResponseBytes ?? 65536, 1, 1048576), scopes = ["openid", "offline_access", "mcp.tools"];
  function redirect(value) {
    const u = new URL(value);
    if (u.username || u.password || u.hash || u.protocol !== "https:" && !(u.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(u.hostname)))
      throw new CloudError("invalid-input");
    return u.href;
  }
  async function post(path, body, json = false) {
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), timeout);
    try {
      const r = await fetcher(issuer + path, {
        method: "POST",
        headers: {
          "content-type": json ? "application/json" : "application/x-www-form-urlencoded",
          accept: "application/json"
        },
        body,
        redirect: "error",
        credentials: "omit",
        referrerPolicy: "no-referrer",
        signal: controller.signal
      });
      if (!r.ok) {
        await r.body?.cancel().catch(() => {
        });
        throw new CloudError(r.status === 401 ? "reauthorization-required" : "provider-error");
      }
      const reader = r.body?.getReader();
      if (!reader) throw new CloudError("protocol");
      let size = 0, s = "";
      const decoder = new TextDecoder("utf-8", { fatal: true });
      try {
        for (; ; ) {
          const p = await reader.read();
          if (p.done) break;
          if ((size += p.value.length) > max) throw new CloudError("capacity");
          s += decoder.decode(p.value, { stream: true });
        }
        s += decoder.decode();
        return object(parseCloudJson(s));
      } finally {
        await reader.cancel().catch(() => {
        });
        reader.releaseLock();
      }
    } finally {
      clearTimeout(timer);
    }
  }
  function tokens(raw, oldRefresh) {
    if (raw.error) throw new CloudError("reauthorization-required");
    if (typeof raw.token_type !== "string" || raw.token_type.toLowerCase() !== "bearer")
      throw new CloudError("protocol");
    const scope = typeof raw.scope === "string" ? raw.scope.split(/\s+/).filter(Boolean) : [...scopes];
    if (scope.some((s) => !scopes.includes(s)) || !scope.includes("mcp.tools"))
      throw new CloudError("forbidden");
    return {
      accessToken: text(raw.access_token, 32768),
      ...raw.refresh_token !== void 0 ? { refreshToken: text(raw.refresh_token, 32768) } : oldRefresh ? { refreshToken: oldRefresh } : {},
      tokenType: "Bearer",
      expiresInSeconds: integer(raw.expires_in, 1),
      scope
    };
  }
  return Object.freeze({
    async register(input) {
      if (typeof input.clientName !== "string" || !input.clientName.trim() || input.clientName.length > 128 || /[\x00-\x1f]/.test(input.clientName))
        throw new CloudError("invalid-input");
      const raw = await post(
        "/connect/register",
        JSON.stringify({
          client_name: input.clientName,
          redirect_uris: [redirect(input.redirectUri)],
          grant_types: ["authorization_code", "refresh_token"],
          response_types: ["code"],
          scope: scopes.join(" "),
          token_endpoint_auth_method: "none"
        }),
        true
      );
      return { clientId: text(raw.client_id, 1024) };
    },
    async authorizationUrl(input) {
      if (!/^[A-Za-z0-9._~-]{43,128}$/.test(input.verifier)) throw new CloudError("invalid-input");
      return issuer + "/oauth2/authorize?" + new URLSearchParams({
        response_type: "code",
        client_id: text(input.clientId, 1024),
        redirect_uri: redirect(input.redirectUri),
        scope: scopes.join(" "),
        state: text(input.state, 256),
        code_challenge: await pkceChallenge(input.verifier),
        code_challenge_method: "S256",
        resource: issuer + "/mcp"
      });
    },
    async exchange(input) {
      if (!/^[A-Za-z0-9._~-]{43,128}$/.test(input.verifier)) throw new CloudError("invalid-input");
      return tokens(
        await post(
          "/oauth2/token",
          new URLSearchParams({
            grant_type: "authorization_code",
            client_id: text(input.clientId, 1024),
            code: text(input.code, 4096),
            redirect_uri: redirect(input.redirectUri),
            code_verifier: input.verifier
          }).toString()
        )
      );
    },
    async refresh(input) {
      return tokens(
        await post(
          "/oauth2/token",
          new URLSearchParams({
            grant_type: "refresh_token",
            client_id: text(input.clientId, 1024),
            refresh_token: text(input.refreshToken, 32768)
          }).toString()
        ),
        input.refreshToken
      );
    }
  });
}
export {
  corosIssuers,
  corosReadTools,
  createCorosClient,
  createCorosHttpClient,
  createCorosHttpTransport,
  createCorosOAuth
};
