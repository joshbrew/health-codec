// src/files/health-xml.ts
import { HealthImportError } from "./binary.js";
import { readXml, xmlRecords } from "./xml.js";
var attr = (node, name) => node.attributes.find((a) => !a.namespaceURI && a.localName === name)?.value;
var required = (node, name) => {
  const value = attr(node, name);
  if (value === void 0) throw new HealthImportError("format");
  return value;
};
async function* readAppleHealthXml(input, options = {}) {
  let found = false, emittedHeader = false;
  let header = [];
  const events = readXml(input, { ...options, allowInternalDoctype: true });
  async function* checked() {
    for await (const e of events) {
      if (e.kind === "start" && e.depth === 0) {
        if (e.name !== "HealthData" || e.namespaceURI) throw new HealthImportError("format", e.offset);
        found = true;
        header = e.attributes;
      }
      yield e;
    }
  }
  for await (const record of xmlRecords(checked(), (e) => e.depth === 1, options)) {
    if (!found) throw new HealthImportError("format");
    if (!emittedHeader) {
      yield { kind: "header", attributes: header };
      emittedHeader = true;
    }
    const node = record.node;
    if (node.namespaceURI) {
      yield { ...record, kind: "other" };
      continue;
    }
    if (node.localName === "Record") {
      const attributes = { type: required(node, "type"), sourceName: required(node, "sourceName"), startDate: required(node, "startDate"), endDate: required(node, "endDate"), ...Object.fromEntries(["sourceVersion", "device", "creationDate", "unit", "value"].flatMap((key) => {
        const value = attr(node, key);
        return value === void 0 ? [] : [[key, value]];
      })) };
      yield { ...record, kind: "record", attributes };
    } else yield { ...record, kind: node.localName === "Correlation" ? "correlation" : node.localName === "Workout" ? "workout" : node.localName === "ActivitySummary" ? "activity-summary" : "other" };
  }
  if (!found) throw new HealthImportError("format");
  if (!emittedHeader) yield { kind: "header", attributes: header };
}
var GPX = "http://www.topografix.com/GPX/1/1";
var TCX = "http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2";
var GPX_EXT = /* @__PURE__ */ new Set(["http://www.garmin.com/xmlschemas/TrackPointExtension/v1", "http://www.garmin.com/xmlschemas/TrackPointExtension/v2"]);
var TCX_EXT = "http://www.garmin.com/xmlschemas/ActivityExtension/v2";
function children(node, name, ns) {
  return node.content.filter((n) => typeof n !== "string" && n.localName === name && n.namespaceURI === ns);
}
function scalar(node, name, ns) {
  const fields = children(node, name, ns);
  if (fields.length > 1 || fields.some((n) => n.content.some((c) => typeof c !== "string"))) throw new HealthImportError("format");
  return fields[0]?.content.join("").trim();
}
function number(text) {
  if (text === void 0) return void 0;
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text)) throw new HealthImportError("format");
  const n = Number(text);
  if (!Number.isFinite(n)) throw new HealthImportError("format");
  return n;
}
function position(latitude, longitude) {
  if (latitude !== void 0 && (Math.abs(latitude) > 90 || longitude === void 0) || longitude !== void 0 && (Math.abs(longitude) > 180 || latitude === void 0)) throw new HealthImportError("format");
  return latitude === void 0 ? {} : { latitude, longitude };
}
function optional(key, value) {
  return value === void 0 ? {} : { [key]: value };
}
function descendants(node, match) {
  const result = [];
  for (const child of node.content) if (typeof child !== "string") {
    if (match(child)) result.push(child);
    result.push(...descendants(child, match));
  }
  return result;
}
function uniqueExtension(node, name, namespaces) {
  const found = descendants(node, (n) => n.localName === name && namespaces.has(n.namespaceURI));
  if (found.length > 1 || found.some((n) => n.content.some((c) => typeof c !== "string"))) throw new HealthImportError("format");
  return number(found[0]?.content.join("").trim());
}
async function* readGpx(input, options = {}) {
  let root = false, containerIndex = -1, segmentIndex = -1;
  const events = readXml(input, options);
  async function* checked() {
    for await (const e of events) {
      if (e.kind === "start") {
        if (e.depth === 0) {
          if (e.localName !== "gpx" || e.namespaceURI !== GPX) throw new HealthImportError("unsupported", e.offset);
          root = true;
        }
        if (e.namespaceURI === GPX && (e.localName === "trk" || e.localName === "rte")) {
          containerIndex++;
          segmentIndex = -1;
        }
        if (e.namespaceURI === GPX && e.localName === "trkseg") segmentIndex++;
      }
      yield e;
    }
  }
  for await (const record of xmlRecords(checked(), (e) => e.namespaceURI === GPX && (["trkpt", "rtept", "wpt", "metadata"].includes(e.localName) || e.depth === 2 && !["trkseg", "rtept"].includes(e.localName)), options)) {
    const n = record.node;
    if (!["trkpt", "rtept", "wpt"].includes(n.localName)) {
      yield { ...record, kind: "metadata" };
      continue;
    }
    const latitude = number(required(n, "lat")), longitude = number(required(n, "lon"));
    const point = { ...position(latitude, longitude), ...optional("altitudeMeters", number(scalar(n, "ele", GPX))), ...optional("time", scalar(n, "time", GPX)), ...optional("heartRateBpm", uniqueExtension(n, "hr", GPX_EXT)), ...optional("cadencePerMinute", uniqueExtension(n, "cad", GPX_EXT)), ...optional("temperatureCelsius", uniqueExtension(n, "atemp", GPX_EXT)) };
    yield { ...record, kind: "point", point, containerIndex, segmentIndex: n.localName === "trkpt" ? segmentIndex : -1 };
  }
  if (!root) throw new HealthImportError("format");
}
async function* readTcx(input, options = {}) {
  let root = false, containerIndex = -1, segmentIndex = -1;
  async function* checked() {
    for await (const e of readXml(input, options)) {
      if (e.kind === "start") {
        if (e.depth === 0) {
          if (e.localName !== "TrainingCenterDatabase" || e.namespaceURI !== TCX) throw new HealthImportError("unsupported", e.offset);
          root = true;
        }
        if (e.namespaceURI === TCX && ["Activity", "Course"].includes(e.localName)) {
          containerIndex++;
          segmentIndex = -1;
        }
        if (e.namespaceURI === TCX && e.localName === "Track") segmentIndex++;
      }
      yield e;
    }
  }
  for await (const record of xmlRecords(checked(), (e) => e.namespaceURI === TCX && (["Trackpoint", "Creator", "Author", "Id", "Notes", "CoursePoint"].includes(e.localName) || e.depth >= 3 && ["TotalTimeSeconds", "DistanceMeters", "Calories", "MaximumSpeed", "Intensity", "TriggerMethod", "Name"].includes(e.localName)), options)) {
    const n = record.node;
    if (n.localName !== "Trackpoint") {
      yield { ...record, kind: "metadata" };
      continue;
    }
    const positions = children(n, "Position", TCX), hearts = children(n, "HeartRateBpm", TCX);
    if (positions.length > 1 || hearts.length > 1) throw new HealthImportError("format");
    const point = { ...position(positions[0] ? number(scalar(positions[0], "LatitudeDegrees", TCX)) : void 0, positions[0] ? number(scalar(positions[0], "LongitudeDegrees", TCX)) : void 0), ...optional("time", scalar(n, "Time", TCX)), ...optional("altitudeMeters", number(scalar(n, "AltitudeMeters", TCX))), ...optional("distanceMeters", number(scalar(n, "DistanceMeters", TCX))), ...optional("heartRateBpm", hearts[0] ? number(scalar(hearts[0], "Value", TCX)) : void 0), ...optional("cadencePerMinute", number(scalar(n, "Cadence", TCX))), ...optional("speedMetersPerSecond", uniqueExtension(n, "Speed", /* @__PURE__ */ new Set([TCX_EXT]))), ...optional("powerWatts", uniqueExtension(n, "Watts", /* @__PURE__ */ new Set([TCX_EXT]))) };
    yield { ...record, kind: "point", point, containerIndex, segmentIndex };
  }
  if (!root) throw new HealthImportError("format");
}
export {
  readAppleHealthXml,
  readGpx,
  readTcx
};
