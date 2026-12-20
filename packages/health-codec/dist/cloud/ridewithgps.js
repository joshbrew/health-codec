// src/integrations/ridewithgps/cloud/ridewithgps.ts
import { CloudError, parseCloudJson } from "./helpers.js";

// src/integrations/ridewithgps/cloud/ridewithgps-routes.ts
function freeze(v) {
  if (v && typeof v === "object") {
    for (const c of Object.values(v)) freeze(c);
    Object.freeze(v);
  }
  return v;
}
var rideWithGpsRoutes = freeze({
  "getCurrentUser": {
    "path": "/api/v1/users/current.json",
    "root": "user",
    "kind": "json",
    "organization": false,
    "parameters": {}
  },
  "listCollections": {
    "path": "/api/v1/collections.json",
    "root": "collections",
    "kind": "json",
    "organization": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      },
      "name": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "visibility": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "public",
          "followers_only",
          "mutual_followers_only",
          "private",
          "members_only",
          "managers_only"
        ]
      }
    }
  },
  "getCollection": {
    "path": "/api/v1/collections/{id}.json",
    "root": "collection",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getPinnedCollection": {
    "path": "/api/v1/collections/pinned.json",
    "root": "collection",
    "kind": "json",
    "organization": false,
    "parameters": {}
  },
  "listEvents": {
    "path": "/api/v1/events.json",
    "root": "events",
    "kind": "json",
    "organization": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      },
      "name": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "visibility": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "public",
          "followers_only",
          "mutual_followers_only",
          "private",
          "members_only",
          "managers_only"
        ]
      },
      "archived": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "true",
          "false"
        ]
      }
    }
  },
  "getEvent": {
    "path": "/api/v1/events/{id}.json",
    "root": "event",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "listExperienceGuidePages": {
    "path": "/api/v1/experiences/{experience_id}/guide_pages.json",
    "root": "guide_pages",
    "kind": "json",
    "organization": true,
    "parameters": {
      "experience_id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "getExperienceGuidePage": {
    "path": "/api/v1/experiences/{experience_id}/guide_pages/{id}.json",
    "root": "guide_page",
    "kind": "json",
    "organization": true,
    "parameters": {
      "experience_id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "listExperiencePackages": {
    "path": "/api/v1/experiences/{experience_id}/packages.json",
    "root": "packages",
    "kind": "json",
    "organization": true,
    "parameters": {
      "experience_id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      }
    }
  },
  "getExperiencePackage": {
    "path": "/api/v1/experiences/{experience_id}/packages/{id}.json",
    "root": "package",
    "kind": "json",
    "organization": true,
    "parameters": {
      "experience_id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "listExperiences": {
    "path": "/api/v1/experiences.json",
    "root": "experiences",
    "kind": "json",
    "organization": true,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      },
      "name": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "archived": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "true",
          "false"
        ]
      }
    }
  },
  "getExperience": {
    "path": "/api/v1/experiences/{id}.json",
    "root": "experience",
    "kind": "json",
    "organization": true,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "listPointsOfInterest": {
    "path": "/api/v1/points_of_interest.json",
    "root": "points_of_interest",
    "kind": "json",
    "organization": true,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      }
    }
  },
  "getPointOfInterest": {
    "path": "/api/v1/points_of_interest/{id}.json",
    "root": "point_of_interest",
    "kind": "json",
    "organization": true,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "listRoutes": {
    "path": "/api/v1/routes.json",
    "root": "routes",
    "kind": "json",
    "organization": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      },
      "name": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "visibility": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "public",
          "followers_only",
          "mutual_followers_only",
          "private",
          "members_only",
          "managers_only"
        ]
      },
      "distance_min": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "distance_max": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "elevation_gain_min": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "elevation_gain_max": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "archived": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "true",
          "false"
        ]
      }
    }
  },
  "getRoute": {
    "path": "/api/v1/routes/{id}.json",
    "root": "route",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getRoutePolyline": {
    "path": "/api/v1/routes/{id}/polyline.json",
    "root": "polyline",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "downloadRoute": {
    "path": "/api/v1/routes/{id}.{format}",
    "root": null,
    "kind": "bytes",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "format": {
        "location": "path",
        "type": "string",
        "required": true,
        "values": [
          "gpx",
          "tcx",
          "fit",
          "kml"
        ]
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getSyncInfo": {
    "path": "/api/v1/sync.json",
    "root": "items",
    "kind": "json",
    "organization": false,
    "parameters": {
      "since": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "assets": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "routes",
          "trips",
          "routes,trips"
        ]
      }
    }
  },
  "getTask": {
    "path": "/api/v1/tasks/{id}.json",
    "root": "task",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "listTrips": {
    "path": "/api/v1/trips.json",
    "root": "trips",
    "kind": "json",
    "organization": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      },
      "name": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "visibility": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "public",
          "followers_only",
          "mutual_followers_only",
          "private",
          "members_only",
          "managers_only"
        ]
      },
      "distance_min": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "distance_max": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "elevation_gain_min": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "elevation_gain_max": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "stationary": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "true",
          "false"
        ]
      }
    }
  },
  "getTrip": {
    "path": "/api/v1/trips/{id}.json",
    "root": "trip",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getTripPolyline": {
    "path": "/api/v1/trips/{id}/polyline.json",
    "root": "polyline",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "downloadTrip": {
    "path": "/api/v1/trips/{id}.{format}",
    "root": null,
    "kind": "bytes",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "format": {
        "location": "path",
        "type": "string",
        "required": true,
        "values": [
          "gpx",
          "tcx",
          "fit",
          "kml"
        ]
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  }
});

// src/integrations/ridewithgps/cloud/ridewithgps.ts
var origin = "https://ridewithgps.com";
var base = origin + "/api/v1";
var encoder = new TextEncoder();
var day = 864e5;
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
function text(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
}
function secret(v) {
  const s = text(v, 16384);
  if (/\s/.test(s)) throw new CloudError("invalid-input");
  return s;
}
function integer(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("invalid-input");
  return v;
}
function id(v) {
  const s = typeof v === "number" ? String(integer(v, 1)) : text(v, 32);
  if (!/^[1-9][0-9]{0,31}$/.test(s)) throw new CloudError("protocol");
  return s;
}
var hex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
var hash = async (v) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(v))));
function timestamp(v, allowDate = false) {
  const s = text(v, 64), m = /^(\d{4}-\d\d-\d\d)(?:T(\d\d:\d\d:\d\d)(?:\.\d{1,9})?(Z|[+-]\d\d:\d\d))?$/.exec(s);
  if (!m || !allowDate && !m[2]) throw new CloudError("protocol");
  const local = m[1] + "T" + (m[2] ?? "00:00:00"), n = Date.parse(local + "Z");
  if (!Number.isFinite(n) || new Date(n).toISOString().slice(0, 19) !== local || !Number.isFinite(Date.parse(s))) throw new CloudError("protocol");
  return s;
}
var rideWithGpsScopes = Object.freeze(["user"]);
function scopes(value) {
  const list = typeof value === "string" ? value.trim().split(/[\s,]+/) : value;
  if (!Array.isArray(list) || list.length !== 1 || list[0] !== "user") throw new CloudError("forbidden");
  return ["user"];
}
var rideWithGpsRedactedKeys = Object.freeze(["api_key", "auth_token", "access_token", "refresh_token", "client_secret", "password", "privacy_code", "guest_code", "guide_code", "invite_url"]);
var urlSecrets = /* @__PURE__ */ new Set([...rideWithGpsRedactedKeys, "token"]);
function clean(value, depth = 0) {
  if (depth > 64) throw new CloudError("capacity");
  if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
  if (value && typeof value === "object") {
    const out = /* @__PURE__ */ Object.create(null);
    for (const [k, v] of Object.entries(value)) if (!rideWithGpsRedactedKeys.includes(k)) out[k] = clean(v, depth + 1);
    return out;
  }
  if (typeof value === "string" && /^https?:\/\//i.test(value)) {
    try {
      const url = new URL(value);
      let changed = false;
      for (const k of [...url.searchParams.keys()]) if (urlSecrets.has(k.toLowerCase())) {
        url.searchParams.delete(k);
        changed = true;
      }
      if (changed) return url.href;
    } catch {
    }
  }
  return value;
}
var rideWithGpsTrackUnits = Object.freeze({ trip: Object.freeze({ x: "longitude degrees", y: "latitude degrees", d: "metres", e: "metres", t: "Unix seconds", s: "km/h", T: "degrees Celsius", h: "bpm", c: "rpm", p: "watts", pb: "percent L/R", lap: "boolean", k: "exclude-from-metrics boolean", m: "user-modified boolean" }), route: Object.freeze({ x: "longitude degrees", y: "latitude degrees", d: "metres", e: "metres", S: "surface enum", R: "highway enum" }), course: Object.freeze({ x: "longitude degrees", y: "latitude degrees", d: "metres", i: "track index string", t: "cue type string", n: "cue text", _e: "user-edited boolean" }) });
function authHeaders(auth) {
  if (auth?.kind === "oauth2") return Object.freeze({ authorization: "Bearer " + secret(auth.accessToken), accept: "application/json" });
  if (auth?.kind !== "basic") throw new CloudError("invalid-input");
  const key = secret(auth.apiKey), token = secret(auth.authToken);
  if (!/^[\x21-\x7e]+$/.test(key + token) || key.includes(":")) throw new CloudError("invalid-input");
  return Object.freeze({ authorization: "Basic " + btoa(key + ":" + token), accept: "application/json" });
}
function routeFor(operation) {
  if (typeof operation !== "string" || !Object.hasOwn(rideWithGpsRoutes, operation)) throw new CloudError("invalid-input");
  return rideWithGpsRoutes[operation];
}
function urlFor(operation, input = {}) {
  const route = routeFor(operation), params = object(input);
  if (Object.keys(params).length > 20) throw new CloudError("invalid-input");
  for (const k of Object.keys(params)) if (!Object.hasOwn(route.parameters, k)) throw new CloudError("invalid-input");
  let path = route.path;
  const query = new URLSearchParams();
  for (const [name, p] of Object.entries(route.parameters)) {
    const raw = params[name];
    if (raw === void 0) {
      if (p.required) throw new CloudError("invalid-input");
      continue;
    }
    let value;
    if (p.location === "path" && name !== "format") value = id(raw);
    else if (p.type === "integer") {
      if (typeof raw === "string" && !/^(?:0|[1-9][0-9]{0,15})$/.test(raw)) throw new CloudError("invalid-input");
      value = String(integer(typeof raw === "string" ? Number(raw) : raw, p.minimum ?? 0, p.maximum ?? Number.MAX_SAFE_INTEGER));
    } else {
      value = name === "since" ? timestamp(raw, true) : text(raw, name === "privacy_code" ? 2048 : 512);
      if (p.values && !p.values.includes(value) && !(name === "visibility" && ["members_only", "managers_only"].includes(value))) throw new CloudError("invalid-input");
    }
    if (p.location === "path") path = path.replace("{" + name + "}", encodeURIComponent(value));
    else query.set(name, value);
  }
  if (path.includes("{")) throw new CloudError("invalid-input");
  for (const pair of [["distance_min", "distance_max"], ["elevation_gain_min", "elevation_gain_max"]]) if (params[pair[0]] !== void 0 && params[pair[1]] !== void 0 && Number(params[pair[0]]) > Number(params[pair[1]])) throw new CloudError("invalid-input");
  return origin + path + (query.size ? "?" + query : "");
}
function createRideWithGpsDataClient(options) {
  if (typeof options.request !== "function" || options.assetAccess !== void 0 && !["owned", "visible"].includes(options.assetAccess) || options.organizationContent !== void 0 && typeof options.organizationContent !== "boolean") throw new CloudError("invalid-input");
  const headers = authHeaders(options.authentication), subject = options.providerUserId === void 0 ? void 0 : id(options.providerUserId), access = options.assetAccess ?? "owned";
  const owner = (row, required = false) => {
    if (required && (subject === void 0 || row.user_id === void 0)) throw new CloudError("forbidden");
    if (subject !== void 0 && row.user_id !== void 0 && id(row.user_id) !== subject) throw new CloudError("forbidden");
  };
  async function readRaw(operation, input) {
    const r = routeFor(operation);
    if (r.kind !== "json") throw new CloudError("invalid-input");
    if (r.organization && !options.organizationContent) throw new CloudError("forbidden");
    const url = urlFor(operation, input), p = input;
    if (operation === "getRoutePolyline" || operation === "getTripPolyline") await readRaw(operation === "getRoutePolyline" ? "getRoute" : "getTrip", { id: id(p.id), ...p.privacy_code ? { privacy_code: text(p.privacy_code) } : {} });
    const response = await options.request({ url, headers, numericMode: "lossless-integers" }), data = object(clean(response.data));
    if (r.root === null || !Object.hasOwn(data, r.root)) throw new CloudError("protocol");
    if (operation === "getCurrentUser") {
      const row = object(data.user);
      if (subject !== void 0 && id(row.id) !== subject) throw new CloudError("forbidden");
      id(row.id);
    }
    if (["getRoute", "getTrip", "getCollection", "getEvent", "getTask"].includes(operation)) {
      const row = object(data[r.root]);
      if (id(row.id) !== id(p.id)) throw new CloudError("protocol");
      if (access === "owned" || operation === "getTask") owner(row, true);
    }
    if (operation === "getPinnedCollection") owner(object(data.collection), true);
    if (operation === "getRoutePolyline" || operation === "getTripPolyline") {
      const row = object(data.polyline);
      if (id(row.parent_id) !== id(p.id) || row.parent_type !== (operation === "getRoutePolyline" ? "route" : "trip")) throw new CloudError("protocol");
    }
    if (operation === "getExperienceGuidePage" || operation === "getExperiencePackage") {
      const row = object(data[r.root]);
      if (id(row.id) !== id(p.id) || id(row.experience_id) !== id(p.experience_id)) throw new CloudError("protocol");
    }
    if (["listExperienceGuidePages", "listExperiencePackages"].includes(operation)) {
      const rows = data[r.root];
      if (!Array.isArray(rows)) throw new CloudError("protocol");
      for (const raw of rows) if (id(object(raw).experience_id) !== id(p.experience_id)) throw new CloudError("protocol");
    }
    if (operation === "getExperience" || operation === "getPointOfInterest") {
      const row = object(data[r.root]);
      if (id(row.id) !== id(p.id)) throw new CloudError("protocol");
    }
    return { data, headers: response.headers };
  }
  const read = readRaw;
  const json = async (op, input) => (await read(op, input)).data;
  return Object.freeze({
    read,
    user: () => json("getCurrentUser", {}),
    sync: (since, assets) => json("getSyncInfo", { since, ...assets ? { assets } : {} }),
    routes: Object.freeze({ list: (input = {}) => json("listRoutes", input), get: (value) => json("getRoute", { id: value }), polyline: (value) => json("getRoutePolyline", { id: value }) }),
    trips: Object.freeze({ list: (input = {}) => json("listTrips", input), get: (value) => json("getTrip", { id: value }), polyline: (value) => json("getTripPolyline", { id: value }) }),
    collections: Object.freeze({ list: (input = {}) => json("listCollections", input), get: (value) => json("getCollection", { id: value }), pinned: () => json("getPinnedCollection", {}) }),
    events: Object.freeze({ list: (input = {}) => json("listEvents", input), get: (value) => json("getEvent", { id: value }) }),
    experiences: Object.freeze({ list: (input = {}) => json("listExperiences", input), get: (value) => json("getExperience", { id: value }), guidePages: (experienceId) => json("listExperienceGuidePages", { experience_id: experienceId }), packages: (experienceId, input = {}) => json("listExperiencePackages", { ...input, experience_id: experienceId }) }),
    pointsOfInterest: Object.freeze({ list: (input = {}) => json("listPointsOfInterest", input), get: (value) => json("getPointOfInterest", { id: value }) }),
    task: (value) => json("getTask", { id: value })
  });
}
function createRideWithGpsFileClient(options) {
  if (typeof options.requestBytes !== "function") throw new CloudError("invalid-input");
  const api = createRideWithGpsDataClient(options), headers = authHeaders(options.authentication), maxResponseBytes = integer(options.maxResponseBytes ?? 8 * 1024 * 1024, 1, 32 * 1024 * 1024);
  return Object.freeze({ async download(kind, value, format, privacyCode) {
    if (!["route", "trip"].includes(kind) || !["gpx", "tcx", "fit", "kml"].includes(format)) throw new CloudError("invalid-input");
    const key = id(value), params = { id: key, format, ...privacyCode === void 0 ? {} : { privacy_code: secret(privacyCode) } };
    const url = urlFor(kind === "route" ? "downloadRoute" : "downloadTrip", params);
    await api.read(kind === "route" ? "getRoute" : "getTrip", { id: key, ...privacyCode === void 0 ? {} : { privacy_code: privacyCode } });
    const result = await options.requestBytes({ url, headers: { ...headers, accept: "application/octet-stream" }, maxResponseBytes });
    if (!(result.bytes instanceof Uint8Array) || result.bytes.length > maxResponseBytes) throw new CloudError("capacity");
    return { format, bytes: result.bytes.slice(), contentType: text(result.contentType, 256) };
  } });
}
async function revokeRideWithGpsAccess(options) {
  await options.request({ url: origin + "/oauth/revoke.json", method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ client_id: secret(options.clientId), client_secret: secret(options.clientSecret), token: secret(options.accessToken) }), allowEmptyResponse: true });
}
function createRideWithGpsProvider(options) {
  const providerId = text(options.id ?? "ridewithgps", 128), kind = options.authentication?.kind;
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId) || !["personal-token", "oauth2"].includes(kind)) throw new CloudError("invalid-input");
  const size = integer(options.pageSize ?? 50, 20, 200), maxPages = integer(options.maxPagesPerCycle ?? 1e4, 1, 1e6), maxChanges = integer(options.maxSyncChanges ?? 200, 1, 250), interval = integer(options.minimumSyncIntervalMs ?? 36e5, 6e4, 31536e6), fullEvery = integer(options.fullReconciliationMs ?? Math.max(7 * day, interval), interval, 31536e6), overlap = integer(options.syncOverlapMs ?? 3e5, 1e3, day);
  if (options.organizationContent !== void 0 && typeof options.organizationContent !== "boolean") throw new CloudError("invalid-input");
  const oauth = options.authentication.kind === "oauth2" ? options.authentication : void 0, apiKey = options.authentication.kind === "personal-token" ? secret(options.authentication.apiKey) : void 0;
  const clientId = oauth ? secret(oauth.clientId) : "", clientSecret = oauth ? secret(oauth.clientSecret) : "";
  let redirectUri = "";
  if (oauth) {
    let u;
    try {
      u = new URL(oauth.redirectUri);
    } catch {
      throw new CloudError("invalid-input");
    }
    if (u.username || u.password || u.hash || u.protocol !== "https:" && !(u.protocol === "http:" && ["127.0.0.1", "[::1]"].includes(u.hostname))) throw new CloudError("invalid-input");
    redirectUri = u.href;
  }
  const key = oauth ? crypto.subtle.importKey("raw", encoder.encode(clientSecret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]) : void 0;
  const tag = hash(JSON.stringify([providerId, kind, clientId, apiKey ?? null, size, maxPages, maxChanges, overlap, fullEvery, !!options.organizationContent]));
  const message = (c, metadata) => encoder.encode(JSON.stringify([providerId, clientId, redirectUri, c.kind, c.accessToken, c.refreshToken ?? null, c.expiresAtMs ?? null, c.scopes, metadata]));
  async function validate(c) {
    scopes(c.scopes);
    if (c.kind !== kind || c.refreshToken !== void 0 || c.expiresAtMs !== void 0) throw new CloudError("forbidden");
    if (oauth) {
      const p = object(c.providerData), meta = object(p.meta), signature = text(p.binding, 64);
      if (!/^[a-f0-9]{64}$/.test(signature) || !await crypto.subtle.verify("HMAC", await key, Uint8Array.from(signature.match(/../g), (s) => parseInt(s, 16)), message(c, meta))) throw new CloudError("forbidden");
    }
  }
  const api = (ctx) => createRideWithGpsDataClient({ request: ctx.request, authentication: ctx.credential.kind === "personal-token" ? { kind: "basic", apiKey, authToken: ctx.credential.accessToken } : { kind: "oauth2", accessToken: ctx.credential.accessToken }, ...ctx.target.providerUserId ? { providerUserId: ctx.target.providerUserId } : {}, organizationContent: !!options.organizationContent });
  const list = {
    routes: { operation: "listRoutes", root: "routes", detail: "getRoute", single: "route", archive: true },
    trips: { operation: "listTrips", root: "trips", detail: "getTrip", single: "trip", archive: false },
    collections: { operation: "listCollections", root: "collections", detail: "getCollection", single: "collection", archive: false },
    events: { operation: "listEvents", root: "events", detail: "getEvent", single: "event", archive: true },
    ...options.organizationContent ? { experiences: { operation: "listExperiences", root: "experiences", detail: "getExperience", single: "experience", archive: true }, "points-of-interest": { operation: "listPointsOfInterest", root: "points_of_interest", detail: "getPointOfInterest", single: "point_of_interest", archive: false } } : {}
  };
  const metrics = { profile: { scopes: ["user"], minIntervalMs: interval }, pinned: { scopes: ["user"], minIntervalMs: interval } };
  for (const name of Object.keys(list)) metrics[name] = { scopes: ["user"], minIntervalMs: interval, objectReconciliation: true };
  async function record(raw, key2) {
    const row = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : void 0;
    let observed;
    try {
      if (row?.departed_at !== void 0 && row.departed_at !== null) observed = Date.parse(timestamp(row.departed_at));
    } catch {
    }
    return { id: key2, revision: await hash(JSON.stringify(raw)), ...observed !== void 0 ? { observedTimeMs: observed } : {}, data: raw };
  }
  async function exact(ctx, metric, value) {
    const entry = list[metric];
    if (!entry) throw new CloudError("invalid-input");
    try {
      const response = await api(ctx).read(entry.detail, { id: value }), row = object(object(response.data)[entry.single]);
      return record(row, value);
    } catch (error) {
      if (error instanceof CloudError && error.upstreamStatus === 404) return { id: value, deleted: true };
      throw error;
    }
  }
  function sync(raw, metric, previous) {
    const response = object(raw), meta = object(response.meta), stamp = timestamp(meta.rwgps_datetime);
    if (previous !== null && Date.parse(stamp) < Date.parse(previous)) throw new CloudError("protocol");
    if (!Array.isArray(response.items)) throw new CloudError("protocol");
    const pending = /* @__PURE__ */ new Set();
    for (const item of response.items) {
      const row = object(item);
      if (!["route", "trip"].includes(row.item_type) || !["created", "updated", "deleted", "added", "removed"].includes(row.action) || row.item_type !== (metric === "routes" ? "route" : "trip")) throw new CloudError("protocol");
      id(row.item_id);
      id(row.item_user_id);
      timestamp(row.datetime);
      if (!["added", "removed"].includes(row.action)) pending.add(id(row.item_id));
    }
    return { raw: response, stamp, pending };
  }
  const provider = {
    id: providerId,
    environment: "production",
    origins: [origin],
    authKinds: [kind],
    metrics,
    maxConcurrency: 1,
    // Host budget, not a claimed upstream fixed quota. Current API terms ask for restrained caching/webhook-first access.
    rate: options.rate ?? { app: [{ limit: 60, windowMs: 6e4 }, { limit: 2e3, windowMs: day }], minRequestSpacingMs: 150 },
    async verify(ctx) {
      await validate(ctx.credential);
      const user = object(object((await api(ctx).read("getCurrentUser", {})).data).user), subject = id(user.id);
      if (ctx.target.providerUserId !== void 0 && subject !== ctx.target.providerUserId) throw new CloudError("forbidden");
      if (oauth && id(object(object(ctx.credential.providerData).meta).user_id) !== subject) throw new CloudError("forbidden");
      return { providerUserId: subject, scopes: ["user"] };
    },
    async fetchPage(ctx) {
      await validate(ctx.credential);
      const subject = id(ctx.target.providerUserId), client = api(ctx);
      if (!Object.hasOwn(metrics, ctx.metric)) throw new CloudError("invalid-input");
      if (ctx.notification) {
        if (!metrics[ctx.metric].objectReconciliation) throw new CloudError("forbidden");
        return { records: [await exact(ctx, ctx.metric, id(ctx.notification.objectId))], cursor: ctx.cursor, hasMore: false };
      }
      if (ctx.metric === "profile" || ctx.metric === "pinned") {
        const response2 = await client.read(ctx.metric === "profile" ? "getCurrentUser" : "getPinnedCollection", {}), row = object(object(response2.data)[ctx.metric === "profile" ? "user" : "collection"]);
        return { records: [await record(row, subject)], cursor: null, hasMore: false };
      }
      const entry = list[ctx.metric], incremental = ctx.metric === "routes" || ctx.metric === "trips";
      const fresh = (since = null, lastFullMs = 0) => {
        const full = !incremental || since === null || ctx.nowMs - lastFullMs >= fullEvery;
        return { v: 1, tag: "", subject, metric: ctx.metric, done: false, full, phase: incremental && since === null ? "anchor" : full ? "list" : "sync", page: 1, more: true, archived: false, pending: [], fingerprint: null, since, nextSince: null, syncLoaded: false, lastFullMs, pagesRead: 0 };
      };
      let cursor;
      if (ctx.cursor === null) cursor = fresh();
      else {
        const saved = object(ctx.cursor);
        if (saved.v !== 1 || saved.tag !== await tag || saved.subject !== subject || saved.metric !== ctx.metric || !["anchor", "list", "sync"].includes(saved.phase) || typeof saved.done !== "boolean" || typeof saved.full !== "boolean" || typeof saved.more !== "boolean" || typeof saved.archived !== "boolean" || typeof saved.syncLoaded !== "boolean" || !Array.isArray(saved.pending) || saved.pending.length > Math.max(size, maxChanges)) throw new CloudError("protocol");
        integer(saved.page, 1, maxPages + 1);
        integer(saved.pagesRead, 0, maxPages);
        integer(saved.lastFullMs, 0, ctx.nowMs);
        for (const k of saved.pending) id(k);
        if (saved.since !== null) timestamp(saved.since);
        if (saved.nextSince !== null) timestamp(saved.nextSince);
        if (saved.fingerprint !== null && (typeof saved.fingerprint !== "string" || !/^[a-f0-9]{64}$/.test(saved.fingerprint))) throw new CloudError("protocol");
        cursor = structuredClone(saved);
        if (cursor.done) cursor = fresh(cursor.since, cursor.lastFullMs);
      }
      cursor.tag = await tag;
      const finish = () => {
        if (cursor.pending.length) return;
        if (cursor.phase === "sync" && cursor.syncLoaded) {
          cursor.done = true;
          cursor.since = cursor.nextSince;
          if (cursor.full) cursor.lastFullMs = ctx.nowMs;
        } else if (cursor.phase === "list" && !cursor.more && !incremental) {
          cursor.done = true;
          cursor.lastFullMs = ctx.nowMs;
        }
      };
      if (cursor.pending.length) {
        const value = cursor.pending[0], result = await exact(ctx, ctx.metric, value);
        cursor.pending.shift();
        finish();
        return { records: [result], cursor, hasMore: !cursor.done };
      }
      if (cursor.phase === "anchor") {
        const raw = (await client.read("getSyncInfo", { since: new Date(Math.max(0, ctx.nowMs - overlap)).toISOString(), assets: ctx.metric })).data, result = sync(raw, ctx.metric, null);
        cursor.since = result.stamp;
        cursor.phase = "list";
        return { records: [], cursor, hasMore: true };
      }
      if (cursor.phase === "list" && !cursor.more) {
        if (!incremental) {
          finish();
          return { records: [], cursor, hasMore: false };
        }
        cursor.phase = "sync";
      }
      if (cursor.phase === "sync") {
        if (cursor.syncLoaded) {
          finish();
          return { records: [], cursor, hasMore: false };
        }
        if (cursor.since === null) throw new CloudError("protocol");
        const since = new Date(Math.max(0, Date.parse(cursor.since) - overlap)).toISOString();
        const raw = (await client.read("getSyncInfo", { since, assets: ctx.metric })).data, result = sync(raw, ctx.metric, cursor.since);
        if (result.raw.items.length > maxChanges || result.pending.size > maxChanges) throw new CloudError("capacity");
        for (const rawItem of result.raw.items) {
          const item = object(rawItem);
          if (!["added", "removed"].includes(item.action) && id(item.item_user_id) !== subject) throw new CloudError("forbidden");
        }
        cursor.pending = [...result.pending];
        cursor.nextSince = result.stamp;
        cursor.syncLoaded = true;
        finish();
        return { records: [], cursor, hasMore: !cursor.done };
      }
      if (cursor.page > maxPages || cursor.pagesRead >= maxPages) throw new CloudError("capacity");
      const response = object((await client.read(entry.operation, { page: cursor.page, page_size: size, ...entry.archive ? { archived: cursor.archived ? "true" : "false" } : {} })).data), rows = response[entry.root];
      if (!Array.isArray(rows) || rows.length > size) throw new CloudError("protocol");
      const ids = rows.map((v) => id(object(v).id));
      if (new Set(ids).size !== ids.length) throw new CloudError("protocol");
      const fingerprint = await hash(JSON.stringify(ids));
      if (rows.length && fingerprint === cursor.fingerprint) throw new CloudError("protocol");
      cursor.fingerprint = fingerprint;
      const pagination = response.meta === void 0 ? void 0 : object(response.meta).pagination;
      if (pagination !== void 0) {
        const p = object(pagination), pages = integer(p.page_count, 0, maxPages), perPage = integer(p.page_size, 20, 200);
        integer(p.record_count);
        if (perPage > size || rows.length > perPage || pages > 0 && cursor.page > pages || p.next_page_url !== void 0 && p.next_page_url !== null && typeof p.next_page_url !== "string") throw new CloudError("protocol");
        if (p.next_page_url === null && cursor.page < pages) throw new CloudError("protocol");
        cursor.more = cursor.page < pages;
      } else cursor.more = rows.length === size;
      cursor.pagesRead++;
      cursor.page++;
      for (let index = 0; index < rows.length; index++) {
        const row = object(rows[index]);
        if (row.user_id !== void 0 && id(row.user_id) !== subject) {
          if (ctx.metric === "events" || ctx.metric === "collections") continue;
          throw new CloudError("forbidden");
        }
        cursor.pending.push(ids[index]);
      }
      if (!cursor.more && entry.archive && !cursor.archived) {
        cursor.archived = true;
        cursor.page = 1;
        cursor.more = true;
        cursor.fingerprint = null;
      }
      finish();
      return { records: [], cursor, hasMore: !cursor.done };
    }
  };
  if (oauth) return { ...provider, oauth: { authorizationUrl: origin + "/oauth/authorize", clientId, redirectUri, scopes: ["user"], omitScopeParameter: true, pkce: "S256" }, async exchangeCode(ctx) {
    if (ctx.redirectUri !== redirectUri || !ctx.verifier || !/^[A-Za-z0-9._~-]{43,128}$/.test(ctx.verifier)) throw new CloudError("forbidden");
    scopes(ctx.requestedScopes);
    const raw = object((await ctx.request({ url: origin + "/oauth/token.json", method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ grant_type: "authorization_code", code: secret(ctx.code), client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, code_verifier: ctx.verifier }), numericMode: "lossless-integers" })).data);
    if (typeof raw.token_type !== "string" || raw.token_type.toLowerCase() !== "bearer" || raw.expires_in !== void 0 || raw.expires_at !== void 0 || raw.refresh_token !== void 0) throw new CloudError("protocol");
    const granted = scopes(raw.scope), metadata = object(clean(Object.fromEntries(Object.entries(raw).filter(([k]) => k !== "access_token"))));
    id(metadata.user_id);
    const credential = { kind: "oauth2", accessToken: secret(raw.access_token), scopes: granted }, binding = hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key, message(credential, metadata))));
    return { ...credential, providerData: { meta: metadata, binding } };
  } };
  return provider;
}
async function verifyRideWithGpsWebhook(input) {
  if (!(input.body instanceof Uint8Array) || input.body.length > 65536) throw new CloudError("capacity");
  const body = new Uint8Array(input.body), headers = Object.fromEntries(Object.entries(input.headers).map(([k, v]) => [k.toLowerCase(), v])), signature = headers["x-rwgps-signature"];
  if (headers["x-rwgps-api-key"] !== secret(input.apiKey) || typeof signature !== "string" || !/^[a-fA-F0-9]{64}$/.test(signature)) throw new CloudError("forbidden");
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret(input.clientSecret)), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  if (!await crypto.subtle.verify("HMAC", key, Uint8Array.from(signature.match(/../g), (s) => parseInt(s, 16)), body)) throw new CloudError("forbidden");
  let root;
  try {
    root = object(parseCloudJson(new TextDecoder("utf-8", { fatal: true }).decode(body), "lossless-integers"));
  } catch {
    throw new CloudError("protocol");
  }
  if (!Array.isArray(root.notifications) || root.notifications.length > 100) throw new CloudError("protocol");
  const notifications = root.notifications.map((raw) => {
    const row = object(raw), actorUserId = id(row.user_id), itemOwnerUserId = id(row.item_user_id);
    if (!["route", "trip"].includes(row.item_type) || !["created", "updated", "deleted", "added", "removed"].includes(row.action) || !["added", "removed"].includes(row.action) && actorUserId !== itemOwnerUserId) throw new CloudError("protocol");
    return { actorUserId, itemOwnerUserId, itemType: row.item_type, itemId: id(row.item_id), action: row.action, collection: clean(row.collection ?? null) };
  });
  return { bodySha256: hex(new Uint8Array(await crypto.subtle.digest("SHA-256", body))), authentication: "hmac-sha256", freshness: "not-provided", authoritative: false, notifications };
}
export {
  createRideWithGpsDataClient,
  createRideWithGpsFileClient,
  createRideWithGpsProvider,
  revokeRideWithGpsAccess,
  rideWithGpsRedactedKeys,
  rideWithGpsRoutes,
  rideWithGpsScopes,
  rideWithGpsTrackUnits,
  verifyRideWithGpsWebhook
};
