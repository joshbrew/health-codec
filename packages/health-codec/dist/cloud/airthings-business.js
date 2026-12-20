// src/integrations/airthings/cloud/common.ts
import { CloudError as CloudError2 } from "./helpers.js";

// src/integrations/airthings/cloud/validation.ts
import { CloudError } from "./helpers.js";
function json(input) {
  let count = 0, chars = 0;
  function visit(v, depth) {
    if (++count > 65536 || depth > 32)
      throw new CloudError("capacity");
    if (v === null || typeof v === "boolean")
      return v;
    if (typeof v === "number" && Number.isFinite(v))
      return v;
    if (typeof v === "string") {
      chars += v.length;
      if (chars > 1048576)
        throw new CloudError("capacity");
      return v;
    }
    if (!v || typeof v !== "object")
      throw new CloudError("protocol");
    if (Array.isArray(v)) {
      if (v.length > 65536)
        throw new CloudError("capacity");
      const out3 = [];
      for (let i = 0; i < v.length; i++) {
        const d = Object.getOwnPropertyDescriptor(v, String(i));
        if (!d || !("value" in d))
          throw new CloudError("protocol");
        out3.push(visit(d.value, depth + 1));
      }
      return out3;
    }
    if (![Object.prototype, null].includes(Object.getPrototypeOf(v)))
      throw new CloudError("protocol");
    const out2 = /* @__PURE__ */ Object.create(null);
    for (const k of Reflect.ownKeys(v)) {
      const d = Object.getOwnPropertyDescriptor(v, k);
      if (typeof k !== "string" || !d.enumerable || !("value" in d))
        throw new CloudError("protocol");
      chars += k.length;
      if (chars > 1048576)
        throw new CloudError("capacity");
      out2[k] = visit(d.value, depth + 1);
    }
    return out2;
  }
  const out = visit(input, 0);
  if (new TextEncoder().encode(JSON.stringify(out)).length > 1048576)
    throw new CloudError("capacity");
  return out;
}
function ratePolicy(input) {
  const v = json(input);
  const windows = (a) => {
    if (!Array.isArray(a) || a.length > 8)
      throw new CloudError("invalid-input");
    return a.map((w) => {
      if (!Number.isSafeInteger(w.limit) || w.limit < 1 || w.limit > 1e6 || !Number.isSafeInteger(w.windowMs) || w.windowMs < 100 || w.windowMs > 26784e5)
        throw new CloudError("invalid-input");
      return Object.freeze({ limit: w.limit, windowMs: w.windowMs });
    });
  };
  const app = windows(v.app);
  if (!app.length || v.minRequestSpacingMs !== void 0 && (!Number.isSafeInteger(v.minRequestSpacingMs) || v.minRequestSpacingMs < 0 || v.minRequestSpacingMs > 864e5) || v.resetAfterHeader !== void 0 && !/^(?:x-)?ratelimit-[a-z-]{1,96}$/i.test(v.resetAfterHeader))
    throw new CloudError("invalid-input");
  return Object.freeze({ app: Object.freeze(app), account: Object.freeze(windows(v.account ?? [])), minRequestSpacingMs: v.minRequestSpacingMs ?? 0, ...v.resetAfterHeader ? { resetAfterHeader: v.resetAfterHeader.toLowerCase() } : {} });
}

// src/integrations/airthings/cloud/common.ts
var airthingsCloudOrigins = Object.freeze({ consumer: "https://consumer-api.airthings.com", business: "https://ext-api.airthings.com", accounts: "https://accounts-api.airthings.com" });
var text = (v, max = 2048) => {
  if (typeof v !== "string" || /[\x00-\x1f\x7f]/.test(v))
    throw new CloudError2("invalid-input");
  if (!v.length || v.length > max)
    throw new CloudError2("invalid-input");
  return v;
};
var int = (v, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new CloudError2("invalid-input");
  return v;
};
function object(v) {
  if (!v || typeof v !== "object" || Array.isArray(v) || ![Object.prototype, null].includes(Object.getPrototypeOf(v)))
    throw new CloudError2("protocol");
  return v;
}
function fields(v, allowed) {
  const o = object(v), out = /* @__PURE__ */ Object.create(null);
  for (const k of Reflect.ownKeys(o)) {
    const d = Object.getOwnPropertyDescriptor(o, k);
    if (typeof k !== "string" || !allowed.includes(k) || !d.enumerable || !("value" in d))
      throw new CloudError2("invalid-input");
    out[k] = d.value;
  }
  return out;
}
var sha = async (v) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(v))))].map((n) => n.toString(16).padStart(2, "0")).join("");
function airthingsCloudRead(options, mode) {
  const o = fields(options, ["request", "accountId", "accessToken"]), request = o.request, accountId = o.accountId === void 0 ? void 0 : text(o.accountId, 128), token = o.accessToken;
  if (typeof request !== "function" || typeof token !== "string" && typeof token !== "function")
    throw new CloudError2("invalid-input");
  if (typeof token === "string")
    text(token, 16384);
  return async (route, input = {}) => {
    const requiresAccount = mode === "consumer" ? route.path.includes("{accountId}") : !["/v1/accounts", "/v1/organizations"].includes(route.path);
    if (requiresAccount && accountId === void 0) throw new CloudError2("invalid-input");
    const q = fields(input, route.params.map((p) => p.name)), url = new URL(airthingsCloudOrigins[mode] + route.path.replace("{accountId}", encodeURIComponent(accountId ?? "")));
    if (mode === "business" && route.path !== "/v1/accounts" && route.path !== "/v1/organizations")
      url.searchParams.set("accountId", accountId);
    for (const p of route.params) {
      const value = q[p.name];
      if (value === void 0) {
        if (p.required)
          throw new CloudError2("invalid-input");
        continue;
      }
      const schema = p.schema;
      let values;
      if (schema.type === "array") {
        if (!Array.isArray(value) || value.length > 50 || !value.length)
          throw new CloudError2("invalid-input");
        values = value;
      } else
        values = [value];
      for (const v of values) {
        if (schema.format === "date-time" && typeof v === "number") int(v, 0, Number.MAX_SAFE_INTEGER);
        else if (schema.type === "boolean") {
          if (typeof v !== "boolean")
            throw new CloudError2("invalid-input");
        } else if (["integer", "number"].includes(schema.type))
          int(v, schema.minimum ?? 0, schema.maximum ?? 1e6);
        else {
          text(v);
          if (p.in === "path" && (v === "." || v === ".."))
            throw new CloudError2("invalid-input");
          if (schema.format === "date-time" && !/^\d+$/.test(v) && (!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(v) || !Number.isFinite(Date.parse(v))))
            throw new CloudError2("invalid-input");
        }
        if (schema.enum && !schema.enum.includes(v))
          throw new CloudError2("invalid-input");
        if (p.in === "query")
          url.searchParams.append(p.name, String(v));
      }
    }
    let path = route.path.replace("{accountId}", encodeURIComponent(accountId ?? ""));
    for (const p of route.params)
      if (p.in === "path" && q[p.name] !== void 0)
        path = path.replace("{" + p.name + "}", encodeURIComponent(String(q[p.name])));
    if (path.includes("{"))
      throw new CloudError2("invalid-input");
    const destination = new URL(airthingsCloudOrigins[mode] + path);
    destination.search = url.search;
    try {
      const access = text(typeof token === "function" ? await token() : token, 16384);
      const r = await request({ url: destination.href, headers: { authorization: "Bearer " + access }, method: "GET" });
      json(r.data);
      object(r.data);
      return r.data;
    } catch (e) {
      throw e instanceof CloudError2 ? e : new CloudError2("provider-error");
    }
  };
}
function array(v, max = 1e4) {
  if (!Array.isArray(v) || v.length > max)
    throw new CloudError2("protocol");
  return v;
}

// src/integrations/airthings/cloud/business-routes.ts
var airthingsBusinessRoutes = {
  "accounts": {
    "path": "/v1/accounts",
    "params": []
  },
  "devices": {
    "path": "/v1/devices",
    "params": [
      {
        "name": "segmentStartedAfter",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "showInactive",
        "in": "query",
        "required": false,
        "schema": {
          "type": "boolean"
        }
      },
      {
        "name": "limit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32"
        }
      },
      {
        "name": "offset",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32"
        }
      }
    ]
  },
  "device": {
    "path": "/v1/devices/{serialNumber}",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "battery": {
    "path": "/v1/devices/{serialNumber}/battery",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "latestBattery": {
    "path": "/v1/devices/{serialNumber}/latest-battery",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "latestSamples": {
    "path": "/v1/devices/{serialNumber}/latest-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "samples": {
    "path": "/v1/devices/{serialNumber}/samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "hourlyRadon": {
    "path": "/v1/devices/{serialNumber}/hourly-radon-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "mold": {
    "path": "/v1/devices/{serialNumber}/mold-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "virusRisk": {
    "path": "/v1/devices/{serialNumber}/virus-risk-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "occupancy": {
    "path": "/v1/devices/{serialNumber}/occupancy-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "ventilation": {
    "path": "/v1/devices/{serialNumber}/ventilation-samples",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "lengthUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "m",
            "ft"
          ],
          "description": "Measurement unit preference. Defaults to `m`"
        }
      }
    ]
  },
  "thresholdBreaches": {
    "path": "/v1/devices/{serialNumber}/threshold-breaches",
    "params": [
      {
        "name": "serialNumber",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "segments": {
    "path": "/v1/segments",
    "params": [
      {
        "name": "showInactive",
        "in": "query",
        "required": false,
        "schema": {
          "type": "boolean"
        }
      },
      {
        "name": "segmentStartedAfter",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "segmentEndedAfter",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      }
    ]
  },
  "segment": {
    "path": "/v1/segments/{segmentId}",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ]
  },
  "segmentSamples": {
    "path": "/v1/segments/{segmentId}/samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "segmentMold": {
    "path": "/v1/segments/{segmentId}/mold-samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "segmentVirusRisk": {
    "path": "/v1/segments/{segmentId}/virus-risk-samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "segmentOccupancy": {
    "path": "/v1/segments/{segmentId}/occupancy-samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      }
    ]
  },
  "segmentVentilation": {
    "path": "/v1/segments/{segmentId}/ventilation-samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "lengthUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "m",
            "ft"
          ],
          "description": "Measurement unit preference. Defaults to `m`"
        }
      }
    ]
  },
  "segmentHourlyRadon": {
    "path": "/v1/segments/{segmentId}/hourly-radon-samples",
    "params": [
      {
        "name": "segmentId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "start",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "end",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "format": "date-time"
        }
      },
      {
        "name": "resolution",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "HOUR",
            "FOUR_HOURS",
            "DAY",
            "THREE_DAYS",
            "WEEK"
          ],
          "description": "Set the averaging timespan of samples"
        }
      },
      {
        "name": "pageSize",
        "in": "query",
        "required": false,
        "schema": {
          "type": "number",
          "format": "int32",
          "maximum": 5e3,
          "minimum": 1
        }
      },
      {
        "name": "cursor",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "locations": {
    "path": "/v1/locations",
    "params": []
  },
  "location": {
    "path": "/v1/locations/{locationId}",
    "params": [
      {
        "name": "locationId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      }
    ]
  },
  "locationLatestSamples": {
    "path": "/v1/locations/{locationId}/latest-samples",
    "params": [
      {
        "name": "locationId",
        "in": "path",
        "required": true,
        "schema": {
          "type": "string",
          "format": "uuid"
        }
      },
      {
        "name": "measurementSystem",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "US",
            "METRIC"
          ],
          "description": "Measurement unit preference. Defaults to `METRIC`"
        }
      },
      {
        "name": "radonUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "pci",
            "bq"
          ]
        }
      },
      {
        "name": "tempUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "c",
            "f"
          ]
        }
      },
      {
        "name": "pressureUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "hpa",
            "inhg"
          ]
        }
      },
      {
        "name": "vocUnit",
        "in": "query",
        "required": false,
        "schema": {
          "type": "string",
          "enum": [
            "ppb",
            "mgpc"
          ]
        }
      }
    ]
  },
  "webhooks": {
    "path": "/v1/webhooks",
    "params": []
  },
  "organizations": {
    "path": "/v1/organizations",
    "params": []
  }
};

// src/integrations/airthings/cloud/business.ts
function createAirthingsBusinessClient(options) {
  const read = airthingsCloudRead(options, "business");
  if (options.accountId === void 0) return Object.freeze({ accounts: () => read(airthingsBusinessRoutes.accounts) });
  return Object.freeze(Object.fromEntries(Object.entries(airthingsBusinessRoutes).map(([name, route]) => [name, (query = {}) => read(route, query)])));
}

// src/integrations/airthings/cloud/devices.ts
import { defineHealthDevice, healthReady, healthReading } from "../api/index.js";
import { CloudError as CloudError3 } from "./helpers.js";
function airthingsBusinessDevice(client, serialNumber) {
  const serial = text(serialNumber, 128);
  const read = async (field, unit) => {
    const raw = await client.latestSamples({ serialNumber: serial, measurementSystem: "METRIC", tempUnit: "c", pressureUnit: "hpa" });
    const data = object(raw.data), value = data[field];
    if (value !== void 0 && value !== null && (typeof value !== "number" || !Number.isFinite(value))) throw new CloudError3("protocol");
    return healthReading({ present: Object.hasOwn(data, field), value, unit }, raw);
  };
  return defineHealthDevice({
    id: "airthings-business",
    transport: "cloud",
    api: client,
    setup: () => healthReady(client),
    getDevices: async () => healthReading(await client.devices()),
    getProfile: async () => healthReading(await client.device({ serialNumber: serial })),
    getTemperature: () => read("temp", "degC"),
    getPressure: () => read("pressure", "hPa")
  });
}

// src/integrations/airthings/cloud/auth.ts
import { CloudError as CloudError4 } from "./helpers.js";
var airthingsCloudScopes = Object.freeze({ consumer: "read:device:current_values", business: "read:device" });
function createAirthingsAuth(mode, input) {
  if (!Object.hasOwn(airthingsCloudScopes, mode))
    throw new CloudError4("invalid-input");
  const o = fields(input, ["clientId", "clientSecret"]), clientId = text(o.clientId, 256), clientSecret = text(o.clientSecret, 4096), scope = airthingsCloudScopes[mode];
  async function grant(request, nowMs, refreshToken) {
    int(nowMs, 0, Number.MAX_SAFE_INTEGER - 31536e6);
    if (typeof request !== "function")
      throw new CloudError4("invalid-input");
    const body = refreshToken ? { grant_type: "refresh_token", client_id: clientId, client_secret: clientSecret, refresh_token: text(refreshToken, 16384) } : { grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret, scope: [scope] };
    try {
      const r = object((await request({ url: airthingsCloudOrigins.accounts + "/v1/token", method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })).data);
      const accessToken = text(r.access_token, 16384), expires = int(r.expires_in, 1, 31536e3);
      if (r.token_type !== void 0 && (typeof r.token_type !== "string" || r.token_type.toLowerCase() !== "bearer"))
        throw new CloudError4("protocol");
      const scopes = r.scope === void 0 ? [scope] : Array.isArray(r.scope) ? r.scope : typeof r.scope === "string" ? r.scope.split(/\s+/).filter(Boolean) : [];
      if (!scopes.includes(scope) || scopes.some((s) => s !== scope))
        throw new CloudError4("forbidden");
      if (!refreshToken && r.refresh_token !== void 0 || refreshToken && r.refresh_token === void 0)
        throw new CloudError4("protocol");
      return { kind: "oauth2", accessToken, expiresAtMs: nowMs + expires * 1e3, scopes: [scope], ...r.refresh_token === void 0 ? {} : { refreshToken: text(r.refresh_token, 16384) }, providerData: { airthingsMode: mode, grant: refreshToken ? "authorization_code" : "client_credentials" } };
    } catch (e) {
      throw e instanceof CloudError4 ? e : new CloudError4("provider-error");
    }
  }
  return Object.freeze({
    clientCredentials: (request, nowMs) => grant(request, nowMs),
    /** Client credentials re-grants have no refresh token. Business OAuth rotations require a replacement refresh token. */
    renew: (ctx) => {
      if (ctx.credential.kind !== "oauth2" || !ctx.credential.scopes.includes(scope) || mode === "consumer" && ctx.credential.refreshToken)
        throw new CloudError4("forbidden");
      return grant(ctx.request, ctx.nowMs, ctx.credential.refreshToken);
    }
  });
}

// src/integrations/airthings/cloud/provider.ts
import { CloudError as CloudError5 } from "./helpers.js";
var airthingsBusinessHistoryCollections = Object.freeze(["samples", "hourlyRadon", "mold", "virusRisk", "occupancy", "ventilation", "battery"]);
function airthingsCloudProvider(mode, input, clientFactory) {
  const o = fields(input, ["accountId", "clientCredentials", "minimumSyncIntervalMs", "maxPagesPerCycle", "rate", ...mode === "consumer" ? ["serialNumbers", "unit"] : ["feeds"]]), accountId = text(o.accountId, 128), interval = int(o.minimumSyncIntervalMs ?? 9e5, 6e4, 31536e6), maxPages = int(o.maxPagesPerCycle ?? 100, 1, 1e3), auth = o.clientCredentials === void 0 ? void 0 : createAirthingsAuth(mode, o.clientCredentials), scope = airthingsCloudScopes[mode], id = "airthings-" + mode;
  const rate = ratePolicy(o.rate ?? { app: [{ limit: mode === "consumer" ? 120 : 5e3, windowMs: 36e5 }, ...mode === "business" ? [{ limit: 2e3, windowMs: 3e5 }] : []], minRequestSpacingMs: 1e3, ...mode === "consumer" ? { resetAfterHeader: "x-ratelimit-retry-after" } : {} });
  if (!rate.app.some((w) => w.windowMs === 36e5 && w.limit <= (mode === "consumer" ? 120 : 5e3)))
    throw new CloudError5("invalid-input");
  let serials = [], unit = "metric";
  const feeds = /* @__PURE__ */ new Map();
  if (mode === "consumer") {
    serials = Object.freeze(array(o.serialNumbers, 50).map((v) => text(v, 128)));
    if (!serials.length || new Set(serials).size !== serials.length)
      throw new CloudError5("invalid-input");
    if (o.unit !== void 0 && !["metric", "imperial"].includes(o.unit))
      throw new CloudError5("invalid-input");
    unit = o.unit ?? "metric";
  } else
    for (const original of array(o.feeds, 64)) {
      const f = fields(original, ["metric", "serialNumber", "collection", "historyStartMs", "windowMs", "overlapMs"]), metric = text(f.metric, 128), collection = text(f.collection, 64);
      if (!/^[a-zA-Z0-9][a-zA-Z0-9._:@-]*$/.test(metric) || feeds.has(metric) || !["latestSamples", ...airthingsBusinessHistoryCollections].includes(collection))
        throw new CloudError5("invalid-input");
      const history = collection !== "latestSamples", start = history ? int(f.historyStartMs) : 0, window = int(f.windowMs ?? 864e5, 1e3, 31 * 864e5), overlap = int(f.overlapMs ?? window, 0, 31 * 864e5);
      feeds.set(metric, { metric, serialNumber: text(f.serialNumber, 128), collection, historyStartMs: start, windowMs: window, overlapMs: overlap });
    }
  if (mode === "business" && !feeds.size)
    throw new CloudError5("invalid-input");
  const tag = sha({ id, accountId, serials, unit, feeds: [...feeds], clientId: o.clientCredentials === void 0 ? null : o.clientCredentials.clientId, maxPages });
  const ensure = (ctx) => {
    if (ctx.signal.aborted)
      throw new CloudError5("closed");
    if (ctx.target.providerId !== id || ctx.target.environment !== "production" || ctx.credential.kind !== "oauth2" || !ctx.credential.scopes.includes(scope) || ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== accountId)
      throw new CloudError5("forbidden");
  };
  return Object.freeze({
    id,
    environment: "production",
    origins: [airthingsCloudOrigins[mode], airthingsCloudOrigins.accounts],
    authKinds: ["oauth2"],
    metrics: mode === "consumer" ? { current: { scopes: [scope], minIntervalMs: interval } } : Object.fromEntries([...feeds].map(([metric]) => [metric, { scopes: [scope], minIntervalMs: interval }])),
    rate,
    maxConcurrency: 1,
    async verify(ctx) {
      ensure(ctx);
      const data = object(await clientFactory({ request: ctx.request, accountId, accessToken: ctx.credential.accessToken }).accounts());
      const rows = array(data.accounts);
      if (!rows.some((r) => object(r).id === accountId))
        throw new CloudError5("forbidden");
      return { providerUserId: accountId, scopes: [scope] };
    },
    ...auth ? { refreshWithoutToken: true, refresh: async (ctx) => {
      ensure(ctx);
      return auth.renew(ctx);
    } } : {},
    async fetchPage(ctx) {
      ensure(ctx);
      if (ctx.target.providerUserId !== accountId || ctx.notification)
        throw new CloudError5("forbidden");
      const feed = feeds.get(ctx.metric);
      if (mode === "consumer" ? ctx.metric !== "current" : !feed)
        throw new CloudError5("invalid-input");
      const now = int(ctx.nowMs, 0, 864e13), history = mode === "business" && feed.collection !== "latestSamples", fingerprint = await tag, binding = { tag: fingerprint, account: ctx.target.id, owner: ctx.target.ownerId, user: ctx.target.targetUserId, subject: accountId, metric: ctx.metric };
      if (history && feed.historyStartMs > now)
        throw new CloudError5("invalid-input");
      let start = history ? feed.historyStartMs : 0, end = history ? Math.min(start + feed.windowMs, now) : 0, until = now, page = 1, next = null, seen = [];
      if (ctx.cursor !== null) {
        const raw = fields(ctx.cursor, ["tag", "account", "owner", "user", "subject", "metric", "start", "end", "until", "page", "next", "done", "seen"]);
        if (Object.entries(binding).some(([k, v]) => raw[k] !== v) || typeof raw.done !== "boolean" || raw.next !== null && typeof raw.next !== "string")
          throw new CloudError5("protocol");
        const old = raw;
        int(old.start);
        int(old.until, 0, now);
        int(old.end, old.start, old.until);
        int(old.page, 1, maxPages);
        array(old.seen, maxPages).forEach((v) => text(v, 64));
        if (new Set(old.seen).size !== old.seen.length || history && (old.start < feed.historyStartMs || old.end - old.start > feed.windowMs) || !history && (old.start !== 0 || old.end !== 0) || old.done && old.next !== null)
          throw new CloudError5("protocol");
        if (old.done) {
          if (history) {
            start = Math.max(feed.historyStartMs, old.end - feed.overlapMs);
            end = Math.min(start + feed.windowMs, now);
          }
        } else {
          start = old.start;
          end = old.end;
          until = old.until;
          page = old.page + 1;
          next = old.next;
          seen = [...old.seen];
          if (history && (start < feed.historyStartMs || end - start > feed.windowMs) || page > maxPages)
            throw new CloudError5("capacity");
        }
      }
      const client = clientFactory({ request: ctx.request, accountId, accessToken: ctx.credential.accessToken });
      let response, more = false, newNext = null;
      if (mode === "consumer") {
        response = await client.sensors({ sn: serials, pageNumber: page, unit });
        const body = object(response), rows = array(body.results, 50);
        if (typeof body.hasNext !== "boolean")
          throw new CloudError5("protocol");
        const ids = /* @__PURE__ */ new Set();
        for (const r of rows) {
          const v = object(r), serial = text(v.serialNumber, 128);
          if (!serials.includes(serial) || ids.has(serial))
            throw new CloudError5("forbidden");
          ids.add(serial);
        }
        more = body.hasNext;
        if (body.totalPages !== void 0 && int(body.totalPages, 0, 1e4) < page && rows.length || more && body.totalPages !== void 0 && Number(body.totalPages) <= page)
          throw new CloudError5("protocol");
      } else if (!history) {
        response = await client.latestSamples({ serialNumber: feed.serialNumber, measurementSystem: "METRIC" });
        object(object(response).data);
      } else if (start >= end)
        return { records: [], cursor: { ...binding, start, end: Math.max(start, end), until: Math.max(start, until), page: 1, next: null, done: true, seen: [] }, hasMore: false };
      else {
        response = await client[feed.collection]({ serialNumber: feed.serialNumber, start: new Date(start).toISOString(), end: new Date(end).toISOString(), pageSize: 5e3, ...next === null ? {} : { cursor: next } });
        const body = object(response);
        if (feed.collection === "battery") {
          if (body.id !== feed.serialNumber)
            throw new CloudError5("forbidden");
        } else {
          object(body.data);
          if (typeof body.start !== "string" || typeof body.end !== "string" || !["METRIC", "US"].includes(body.measurementSystem))
            throw new CloudError5("protocol");
        }
        if (body.cursor !== void 0 && body.cursor !== null && body.cursor !== "") {
          newNext = text(body.cursor, 2048);
          const h = await sha(newNext);
          if (seen.includes(h))
            throw new CloudError5("protocol");
          seen.push(h);
          more = true;
        }
      }
      if (more && page >= maxPages)
        throw new CloudError5("capacity");
      const data = json({ mode, accountId, ...mode === "consumer" ? { unit, pageNumber: page, serialNumbers: serials } : { serialNumber: feed.serialNumber, collection: feed.collection, ...history ? { requestedStartMs: start, requestedEndMs: end } : {} }, response }), recordId = await sha(data);
      let done = !more;
      if (history && !more && end < until) {
        start = end;
        end = Math.min(start + feed.windowMs, until);
        seen = [];
        more = true;
        done = false;
      }
      const cursor = { ...binding, start, end, until, page, next: newNext, done, seen };
      return { records: [{ id: recordId, data }], cursor, hasMore: more };
    }
  });
}

// src/integrations/airthings/cloud/bootstrap.ts
import { CloudError as CloudError6, retryAfterMs } from "./helpers.js";
async function fetchAirthingsCredentials(mode, credentials, options = {}) {
  const o = fields(options, ["fetch", "signal", "clock", "timeoutMs"]);
  if (o.clock !== void 0 && typeof o.clock !== "function" || o.signal !== void 0 && !(o.signal instanceof AbortSignal))
    throw new CloudError6("invalid-input");
  const auth = createAirthingsAuth(mode, credentials), fetcher = o.fetch ?? globalThis.fetch, now = (o.clock ?? Date.now)(), timeout = int(o.timeoutMs ?? 1e4, 1, 6e4), life = new AbortController();
  int(now, 0, Number.MAX_SAFE_INTEGER - 31536e6);
  if (typeof fetcher !== "function")
    throw new CloudError6("invalid-input");
  let deadline = false;
  const cancel = () => life.abort(), timer = setTimeout(() => {
    deadline = true;
    life.abort();
  }, timeout);
  options.signal?.addEventListener("abort", cancel, { once: true });
  if (options.signal?.aborted)
    cancel();
  const abortable = (p, dispose) => new Promise((resolve, reject) => {
    const aborted = () => {
      life.signal.removeEventListener("abort", aborted);
      reject(new CloudError6(deadline ? "deadline" : "closed"));
    };
    p.then((v) => {
      life.signal.removeEventListener("abort", aborted);
      if (life.signal.aborted) {
        dispose?.(v);
        aborted();
      } else
        resolve(v);
    }, () => {
      life.signal.removeEventListener("abort", aborted);
      reject(new CloudError6(life.signal.aborted ? deadline ? "deadline" : "closed" : "provider-error"));
    });
    life.signal.addEventListener("abort", aborted, { once: true });
    if (life.signal.aborted)
      aborted();
  });
  try {
    if (life.signal.aborted)
      throw new CloudError6("closed");
    return await auth.clientCredentials(async (input) => {
      if (input.url !== airthingsCloudOrigins.accounts + "/v1/token" || input.method !== "POST")
        throw new CloudError6("forbidden");
      const r = await abortable(fetcher(input.url, { method: "POST", headers: input.headers, body: input.body, signal: life.signal, redirect: "error", credentials: "omit", cache: "no-store" }), (late) => {
        void late.body?.cancel().catch(() => {
        });
      });
      if (!r.ok) {
        void r.body?.cancel().catch(() => {
        });
        throw new CloudError6(r.status === 429 ? "rate-limited" : r.status === 401 ? "unauthorized" : r.status === 403 ? "forbidden" : r.status >= 500 ? "transient" : "provider-error", r.status === 429 ? retryAfterMs(r.headers.get("retry-after"), now) : void 0, r.status);
      }
      const advertised = r.headers.get("content-length");
      if (advertised !== null && (!/^\d+$/.test(advertised) || Number(advertised) > 32768)) {
        void r.body?.cancel().catch(() => {
        });
        throw new CloudError6("capacity");
      }
      if (!r.body)
        throw new CloudError6("protocol");
      const reader = r.body.getReader(), parts = [];
      let size = 0;
      try {
        for (; ; ) {
          const p = await abortable(reader.read());
          if (p.done)
            break;
          if ((size += p.value.length) > 32768)
            throw new CloudError6("capacity");
          parts.push(p.value);
        }
      } catch (e) {
        void reader.cancel().catch(() => {
        });
        throw e;
      } finally {
        reader.releaseLock();
      }
      const bytes = new Uint8Array(size);
      let at = 0;
      for (const p of parts) {
        bytes.set(p, at);
        at += p.length;
      }
      let data;
      try {
        data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
      } catch {
        throw new CloudError6("protocol");
      }
      return { data, headers: {} };
    }, now);
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", cancel);
    life.abort();
  }
}

// src/cloud/airthings-business.ts
function createAirthingsBusinessProvider(options) {
  return airthingsCloudProvider("business", options, createAirthingsBusinessClient);
}
export {
  airthingsBusinessDevice,
  airthingsBusinessHistoryCollections,
  airthingsCloudScopes,
  createAirthingsAuth,
  createAirthingsBusinessClient,
  createAirthingsBusinessProvider,
  fetchAirthingsCredentials
};
