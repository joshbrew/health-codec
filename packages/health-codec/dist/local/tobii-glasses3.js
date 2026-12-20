// src/integrations/tobii-glasses3/types.ts
var Glasses3Error = class extends Error {
  constructor(code, remote) {
    super(`Tobii Glasses3: ${code}`);
    this.code = code;
    this.remote = remote;
    this.name = "Glasses3Error";
  }
  code;
  remote;
};

// src/files/binary.ts
var HealthImportError = class extends Error {
  constructor(code, offset = 0) {
    super(`Health file import failed: ${code} at ${offset}`);
    this.code = code;
    this.offset = offset;
    this.name = "HealthImportError";
  }
  code;
  offset;
};
function utf8Length(text) {
  let length = 0;
  for (const c of text) {
    const n = c.codePointAt(0);
    if (n >= 55296 && n <= 57343) throw new HealthImportError("format");
    length += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
  }
  return length;
}

// src/files/json.ts
function parseBoundedJson(text, maxValues, maxDepth, error, options) {
  let at = 0, count = 0;
  const fail = () => {
    throw error("format");
  };
  const ws = () => {
    while (at < text.length && " \r\n	".includes(text[at])) at++;
  };
  const charge = () => {
    if (++count > maxValues) throw error("capacity");
  };
  const string = () => {
    const start = at++;
    let escaped = false;
    while (at < text.length) {
      const c = text[at++];
      if (!escaped && c === '"') {
        try {
          const s = JSON.parse(text.slice(start, at));
          utf8Length(s);
          return s;
        } catch {
          return fail();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail();
  };
  const numeric = /-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?/y;
  const read = (depth) => {
    if (depth > maxDepth) throw error("capacity");
    charge();
    ws();
    const c = text[at];
    if (c === '"') return string();
    if (options?.nonFinite === "number")
      for (const [token, value2] of [
        ["NaN", NaN],
        ["Infinity", Infinity],
        ["-Infinity", -Infinity]
      ]) {
        if (text.startsWith(token, at)) {
          at += token.length;
          return value2;
        }
      }
    if (c === "{" || c === "[") {
      const object = c === "{", result = object ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object) {
          if (text[at] !== '"') return fail();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail();
        ws();
      }
    }
    for (const [token, value2] of [
      ["true", true],
      ["false", false],
      ["null", null]
    ])
      if (text.startsWith(token, at)) {
        at += token.length;
        return value2;
      }
    numeric.lastIndex = at;
    const m = numeric.exec(text);
    if (!m) return fail();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error("capacity");
        return BigInt(m[0]);
      }
      return fail();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail();
  return value;
}

// src/integrations/tobii-glasses3/protocol.ts
function freeze(value) {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
var glasses3Objects = freeze([
  "/",
  "/calibrate",
  "/neighborhood",
  "/neighborhood/ethernet",
  "/neighborhood/ethernet/<SerialNumber>",
  "/neighborhood/wifi",
  "/neighborhood/wifi/<SerialNumber>",
  "/network",
  "/network/ethernet",
  "/network/ethernet/configurations",
  "/network/ethernet/configurations/<UUID>",
  "/network/wifi",
  "/network/wifi/configurations",
  "/network/wifi/configurations/<UUID>",
  "/network/wifi/networks",
  "/network/wifi/networks/<UUID>",
  "/recorder",
  "/recordings",
  "/recordings/<UUID>",
  "/rudimentary",
  "/settings",
  "/system",
  "/system/battery",
  "/system/headunit",
  "/system/hwtests",
  "/system/scenecamera",
  "/system/storage",
  "/upgrade",
  "/webrtc",
  "/webrtc/<UUID>"
]);
var glasses3Protocol = freeze([
  {
    path: "/.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/!remote-host",
    kind: "action",
    args: [],
    result: "string"
  },
  {
    path: "/:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/calibrate.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/calibrate!run",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/calibrate!calibrate",
    kind: "action",
    args: ["boolean"],
    result: "string"
  },
  {
    path: "/calibrate!emit-markers",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/calibrate:marker",
    kind: "signal",
    args: ["real", "array", "array"]
  },
  {
    path: "/neighborhood.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/neighborhood:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/neighborhood/ethernet.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/ethernet:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/neighborhood/ethernet:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/neighborhood/ethernet/<SerialNumber>.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/ethernet/<SerialNumber>.domain",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/ethernet/<SerialNumber>.ipv4",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/ethernet/<SerialNumber>.ipv6",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/ethernet/<SerialNumber>.port",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/ethernet/<SerialNumber>.hostname",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/wifi.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/wifi:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/neighborhood/wifi:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/neighborhood/wifi/<SerialNumber>.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/wifi/<SerialNumber>.domain",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/wifi/<SerialNumber>.ipv4",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/wifi/<SerialNumber>.ipv6",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/wifi/<SerialNumber>.port",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/neighborhood/wifi/<SerialNumber>.hostname",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network.wifi-enable",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/network.wifi-hw-enabled",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/network!reset",
    kind: "action",
    args: [],
    result: null
  },
  {
    path: "/network:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/ethernet.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet.state",
    kind: "property",
    type: "enum",
    writable: false,
    values: [
      "unknown",
      "disconnected",
      "config",
      "auth",
      "ip-config",
      "connected",
      "disconnecting",
      "failed"
    ],
    nullable: false
  },
  {
    path: "/network/ethernet.state-reason",
    kind: "property",
    type: "enum",
    writable: false,
    values: [
      "unknown",
      "none",
      "config-fail",
      "auth-fail",
      "dhcp-fail",
      "config-ip-fail",
      "connection-removed",
      "user-request",
      "carrier",
      "access-point-fail"
    ],
    nullable: false
  },
  {
    path: "/network/ethernet.type",
    kind: "property",
    type: "enum",
    writable: false,
    values: ["unknown", "ethernet", "wifi"],
    nullable: false
  },
  {
    path: "/network/ethernet.mac-address",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet.speed",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet.auto-connect",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet.active-configuration",
    kind: "property",
    type: "string",
    writable: false,
    nullable: true
  },
  {
    path: "/network/ethernet.connected-network",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet.ipv4-address",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet.ipv4-gateway",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet.ipv4-name-servers",
    kind: "property",
    type: "array",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet.ipv6-address",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet.ipv6-gateway",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet.ipv6-name-servers",
    kind: "property",
    type: "array",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet!create-config",
    kind: "action",
    args: ["string"],
    result: "string"
  },
  {
    path: "/network/ethernet!connect",
    kind: "action",
    args: ["string"],
    result: "boolean"
  },
  {
    path: "/network/ethernet!disconnect",
    kind: "action",
    args: [],
    result: null
  },
  {
    path: "/network/ethernet:connected",
    kind: "signal",
    args: []
  },
  {
    path: "/network/ethernet:state-change",
    kind: "signal",
    args: ["enum", "enum"]
  },
  {
    path: "/network/ethernet:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/ethernet:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/ethernet/configurations.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations!find-by-id",
    kind: "action",
    args: ["string"],
    result: "array"
  },
  {
    path: "/network/ethernet/configurations:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/ethernet/configurations:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/ethernet/configurations/<UUID>.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.default",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.id",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.autoconnect",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.ipv4-method",
    kind: "property",
    type: "enum",
    writable: true,
    values: ["manual", "dhcp", "link-local", "disable"],
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.ipv4-address",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.ipv4-gateway",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.ipv4-name-servers",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.ipv6-method",
    kind: "property",
    type: "enum",
    writable: true,
    values: ["manual", "automatic", "dhcp", "link-local", "ignore"],
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.ipv6-address",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.ipv6-gateway",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.ipv6-name-servers",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.dhcp-server-enable",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>.dhcp-server-range-low",
    kind: "property",
    type: "string",
    writable: true,
    nullable: true
  },
  {
    path: "/network/ethernet/configurations/<UUID>.dhcp-server-range-high",
    kind: "property",
    type: "string",
    writable: true,
    nullable: true
  },
  {
    path: "/network/ethernet/configurations/<UUID>.dhcp-server-lease-time",
    kind: "property",
    type: "int",
    writable: true,
    nullable: false
  },
  {
    path: "/network/ethernet/configurations/<UUID>!save",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/network/ethernet/configurations/<UUID>!restore",
    kind: "action",
    args: [],
    result: null
  },
  {
    path: "/network/ethernet/configurations/<UUID>!delete",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/network/wifi.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi.state",
    kind: "property",
    type: "enum",
    writable: false,
    values: [
      "unknown",
      "disconnected",
      "config",
      "auth",
      "ip-config",
      "connected",
      "disconnecting",
      "failed"
    ],
    nullable: false
  },
  {
    path: "/network/wifi.state-reason",
    kind: "property",
    type: "enum",
    writable: false,
    values: [
      "unknown",
      "none",
      "config-fail",
      "auth-fail",
      "dhcp-fail",
      "config-ip-fail",
      "connection-removed",
      "user-request",
      "carrier",
      "access-point-fail"
    ],
    nullable: false
  },
  {
    path: "/network/wifi.type",
    kind: "property",
    type: "enum",
    writable: false,
    values: ["unknown", "ethernet", "wifi"],
    nullable: false
  },
  {
    path: "/network/wifi.mac-address",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi.speed",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi.auto-connect",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi.active-configuration",
    kind: "property",
    type: "string",
    writable: false,
    nullable: true
  },
  {
    path: "/network/wifi.connected-network",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi.ipv4-address",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi.ipv4-gateway",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi.ipv4-name-servers",
    kind: "property",
    type: "array",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi.ipv6-address",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi.ipv6-gateway",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi.ipv6-name-servers",
    kind: "property",
    type: "array",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi!connect-network",
    kind: "action",
    args: ["string", "string"],
    result: "boolean"
  },
  {
    path: "/network/wifi!scan",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/network/wifi!create-config",
    kind: "action",
    args: ["string"],
    result: "string"
  },
  {
    path: "/network/wifi!connect",
    kind: "action",
    args: ["string"],
    result: "boolean"
  },
  {
    path: "/network/wifi!disconnect",
    kind: "action",
    args: [],
    result: null
  },
  {
    path: "/network/wifi:connected",
    kind: "signal",
    args: []
  },
  {
    path: "/network/wifi:state-change",
    kind: "signal",
    args: ["enum", "enum"]
  },
  {
    path: "/network/wifi:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/wifi:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/wifi/configurations.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi/configurations!find-by-id",
    kind: "action",
    args: ["string"],
    result: "array"
  },
  {
    path: "/network/wifi/configurations:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/wifi/configurations:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/wifi/configurations/<UUID>.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.default",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.id",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.autoconnect",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.ipv4-method",
    kind: "property",
    type: "enum",
    writable: true,
    values: ["manual", "dhcp", "link-local", "disable"],
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.ipv4-address",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.ipv4-gateway",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.ipv4-name-servers",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.ipv6-method",
    kind: "property",
    type: "enum",
    writable: true,
    values: ["manual", "automatic", "dhcp", "link-local", "ignore"],
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.ipv6-address",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.ipv6-gateway",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.ipv6-name-servers",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.dhcp-server-enable",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.dhcp-server-range-low",
    kind: "property",
    type: "string",
    writable: true,
    nullable: true
  },
  {
    path: "/network/wifi/configurations/<UUID>.dhcp-server-range-high",
    kind: "property",
    type: "string",
    writable: true,
    nullable: true
  },
  {
    path: "/network/wifi/configurations/<UUID>.dhcp-server-lease-time",
    kind: "property",
    type: "int",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.access-point",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.ssid",
    kind: "property",
    type: "bytes",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.ssid-name",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.security",
    kind: "property",
    type: "enum",
    writable: true,
    values: ["open", "wpa-psk", "unknown"],
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.psk",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>.channel",
    kind: "property",
    type: "int",
    writable: true,
    nullable: false
  },
  {
    path: "/network/wifi/configurations/<UUID>!save",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/network/wifi/configurations/<UUID>!restore",
    kind: "action",
    args: [],
    result: null
  },
  {
    path: "/network/wifi/configurations/<UUID>!delete",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/network/wifi/networks.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi/networks!find-by-ssid",
    kind: "action",
    args: ["bytes"],
    result: "array"
  },
  {
    path: "/network/wifi/networks:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/wifi/networks:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/network/wifi/networks/<UUID>.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi/networks/<UUID>.ssid",
    kind: "property",
    type: "bytes",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi/networks/<UUID>.ssid-name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi/networks/<UUID>.wifi-mode",
    kind: "property",
    type: "enum",
    writable: false,
    values: ["infrastructure", "access-point", "unknown"],
    nullable: false
  },
  {
    path: "/network/wifi/networks/<UUID>.max-bitrate",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi/networks/<UUID>.strength",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/network/wifi/networks/<UUID>.security",
    kind: "property",
    type: "enum",
    writable: false,
    values: ["open", "wpa-psk", "unknown"],
    nullable: false
  },
  {
    path: "/recorder.current-gaze-frequency",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/recorder.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/recorder.visible-name",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/recorder.duration",
    kind: "property",
    type: "real",
    writable: false,
    nullable: false
  },
  {
    path: "/recorder.created",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/recorder.timezone",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/recorder.folder",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/recorder.gaze-samples",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/recorder.valid-gaze-samples",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/recorder.gaze-overlay",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/recorder.uuid",
    kind: "property",
    type: "string",
    writable: false,
    nullable: true
  },
  {
    path: "/recorder.remaining-time",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/recorder!start",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/recorder!stop",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/recorder!cancel",
    kind: "action",
    args: [],
    result: null
  },
  {
    path: "/recorder!snapshot",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/recorder!send-event",
    kind: "action",
    args: ["string", "object"],
    result: "boolean"
  },
  {
    path: "/recorder!meta-insert",
    kind: "action",
    args: ["string", "bytes"],
    result: "boolean"
  },
  {
    path: "/recorder!meta-lookup",
    kind: "action",
    args: ["string"],
    result: "bytes"
  },
  {
    path: "/recorder!meta-keys",
    kind: "action",
    args: [],
    result: "array"
  },
  {
    path: "/recorder:started",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/recorder:stopped",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/recordings.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings!delete",
    kind: "action",
    args: ["string"],
    result: "boolean"
  },
  {
    path: "/recordings:scan-done",
    kind: "signal",
    args: []
  },
  {
    path: "/recordings:scan-start",
    kind: "signal",
    args: []
  },
  {
    path: "/recordings:deleted",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/recordings:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/recordings:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/recordings/<UUID>.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings/<UUID>.visible-name",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/recordings/<UUID>.duration",
    kind: "property",
    type: "real",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings/<UUID>.created",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings/<UUID>.timezone",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings/<UUID>.gaze-samples",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings/<UUID>.valid-gaze-samples",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings/<UUID>.gaze-overlay",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings/<UUID>.folder",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings/<UUID>.http-path",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings/<UUID>.rtsp-path",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/recordings/<UUID>!move",
    kind: "action",
    args: ["string"],
    result: "boolean"
  },
  {
    path: "/recordings/<UUID>!meta-insert",
    kind: "action",
    args: ["string", "bytes"],
    result: "boolean"
  },
  {
    path: "/recordings/<UUID>!meta-lookup",
    kind: "action",
    args: ["string"],
    result: "bytes"
  },
  {
    path: "/recordings/<UUID>!meta-keys",
    kind: "action",
    args: [],
    result: "array"
  },
  {
    path: "/rudimentary.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/rudimentary.scene-scale",
    kind: "property",
    type: "int",
    writable: true,
    nullable: false
  },
  {
    path: "/rudimentary.scene-quality",
    kind: "property",
    type: "int",
    writable: true,
    nullable: false
  },
  {
    path: "/rudimentary.gaze-sample",
    kind: "property",
    type: "object",
    writable: false,
    nullable: false
  },
  {
    path: "/rudimentary.sync-port-sample",
    kind: "property",
    type: "object",
    writable: false,
    nullable: false
  },
  {
    path: "/rudimentary.imu-sample",
    kind: "property",
    type: "object",
    writable: false,
    nullable: false
  },
  {
    path: "/rudimentary.event-sample",
    kind: "property",
    type: "object",
    writable: false,
    nullable: false
  },
  {
    path: "/rudimentary!keepalive",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/rudimentary!send-event",
    kind: "action",
    args: ["string", "object"],
    result: "boolean"
  },
  {
    path: "/rudimentary!calibrate",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/rudimentary:event",
    kind: "signal",
    args: ["real", "object"]
  },
  {
    path: "/rudimentary:scene",
    kind: "signal",
    args: ["real", "bytes"]
  },
  {
    path: "/rudimentary:gaze",
    kind: "signal",
    args: ["real", "object"]
  },
  {
    path: "/rudimentary:sync-port",
    kind: "signal",
    args: ["real", "object"]
  },
  {
    path: "/rudimentary:imu",
    kind: "signal",
    args: ["real", "object"]
  },
  {
    path: "/settings.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/settings.gaze-frequency",
    kind: "property",
    type: "int",
    writable: true,
    nullable: false
  },
  {
    path: "/settings.gaze-overlay",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/settings.mute-audio",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/settings:changed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/system.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/system.version",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/system.recording-unit-serial",
    kind: "property",
    type: "string",
    writable: false,
    nullable: true
  },
  {
    path: "/system.head-unit-serial",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/system.time",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/system.timezone",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/system.ntp-is-enabled",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/system.ntp-is-synchronized",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/system!set-time",
    kind: "action",
    args: ["string"],
    result: "boolean"
  },
  {
    path: "/system!set-timezone",
    kind: "action",
    args: ["string"],
    result: "boolean"
  },
  {
    path: "/system!use-ntp",
    kind: "action",
    args: ["boolean"],
    result: "boolean"
  },
  {
    path: "/system!available-gaze-frequencies",
    kind: "action",
    args: [],
    result: "array"
  },
  {
    path: "/system:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/system:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/system/battery.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/system/battery.level",
    kind: "property",
    type: "real",
    writable: false,
    nullable: false
  },
  {
    path: "/system/battery.remaining-time",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/system/battery.charging",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/system/battery.state",
    kind: "property",
    type: "enum",
    writable: false,
    values: ["full", "good", "low", "verylow", "unknown"],
    nullable: false
  },
  {
    path: "/system/battery:state-changed",
    kind: "signal",
    args: ["enum", "boolean"]
  },
  {
    path: "/system/headunit.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/system/headunit.connection-state",
    kind: "property",
    type: "enum",
    writable: false,
    values: ["connected", "disconnected", "unknown"],
    nullable: false
  },
  {
    path: "/system/headunit:connection-state-changed",
    kind: "signal",
    args: ["enum"]
  },
  {
    path: "/system/hwtests.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/system/hwtests.running",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/system/hwtests.result",
    kind: "property",
    type: "object",
    writable: false,
    nullable: false
  },
  {
    path: "/system/hwtests!run",
    kind: "action",
    args: [],
    result: "boolean"
  },
  {
    path: "/system/hwtests:done",
    kind: "signal",
    args: ["int"]
  },
  {
    path: "/system/scenecamera.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/system/scenecamera.autoexposure-change-speed",
    kind: "property",
    type: "real",
    writable: true,
    nullable: false
  },
  {
    path: "/system/scenecamera.autoexposure-gaze-spot-size",
    kind: "property",
    type: "real",
    writable: true,
    nullable: false
  },
  {
    path: "/system/scenecamera.autoexposure-gaze-spot-weight",
    kind: "property",
    type: "real",
    writable: true,
    nullable: false
  },
  {
    path: "/system/scenecamera.zoomed",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/system/scenecamera.zoom-x",
    kind: "property",
    type: "real",
    writable: false,
    nullable: false
  },
  {
    path: "/system/scenecamera.zoom-y",
    kind: "property",
    type: "real",
    writable: false,
    nullable: false
  },
  {
    path: "/system/scenecamera!zoom-on",
    kind: "action",
    args: ["real", "real"],
    result: "string"
  },
  {
    path: "/system/scenecamera!zoom-off",
    kind: "action",
    args: [],
    result: "string"
  },
  {
    path: "/system/scenecamera:changed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/system/storage.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/system/storage.free",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/system/storage.size",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/system/storage.remaining-time",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/system/storage.space-state",
    kind: "property",
    type: "enum",
    writable: false,
    values: ["good", "low", "verylow", "unknown"],
    nullable: false
  },
  {
    path: "/system/storage.card-state",
    kind: "property",
    type: "enum",
    writable: false,
    values: [
      "not-inserted",
      "not-available",
      "read-only",
      "available",
      "failure"
    ],
    nullable: false
  },
  {
    path: "/system/storage.busy",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/system/storage:state-changed",
    kind: "signal",
    args: ["enum", "enum"]
  },
  {
    path: "/system/storage:busy-changed",
    kind: "signal",
    args: ["boolean"]
  },
  {
    path: "/upgrade.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/upgrade.in-progress",
    kind: "property",
    type: "boolean",
    writable: false,
    nullable: false
  },
  {
    path: "/upgrade:progress",
    kind: "signal",
    args: ["real", "real"]
  },
  {
    path: "/upgrade:completed",
    kind: "signal",
    args: ["boolean"]
  },
  {
    path: "/webrtc.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/webrtc!delete",
    kind: "action",
    args: ["string"],
    result: "boolean"
  },
  {
    path: "/webrtc!create",
    kind: "action",
    args: [],
    result: "string"
  },
  {
    path: "/webrtc!play",
    kind: "action",
    args: ["string"],
    result: "string"
  },
  {
    path: "/webrtc:child-added",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/webrtc:child-removed",
    kind: "signal",
    args: ["string"]
  },
  {
    path: "/webrtc/<UUID>.current-gaze-frequency",
    kind: "property",
    type: "int",
    writable: false,
    nullable: false
  },
  {
    path: "/webrtc/<UUID>.name",
    kind: "property",
    type: "string",
    writable: false,
    nullable: false
  },
  {
    path: "/webrtc/<UUID>.turn-server",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/webrtc/<UUID>.stun-server",
    kind: "property",
    type: "string",
    writable: true,
    nullable: false
  },
  {
    path: "/webrtc/<UUID>.iframe-stream",
    kind: "property",
    type: "boolean",
    writable: true,
    nullable: false
  },
  {
    path: "/webrtc/<UUID>!send-event",
    kind: "action",
    args: ["string", "object"],
    result: "boolean"
  },
  {
    path: "/webrtc/<UUID>!start",
    kind: "action",
    args: ["string"],
    result: "boolean"
  },
  {
    path: "/webrtc/<UUID>!keepalive",
    kind: "action",
    args: [],
    result: null
  },
  {
    path: "/webrtc/<UUID>!setup",
    kind: "action",
    args: [],
    result: "string"
  },
  {
    path: "/webrtc/<UUID>!add-ice-candidate",
    kind: "action",
    args: ["int", "string"],
    result: null
  },
  {
    path: "/webrtc/<UUID>!get-ice-candidates",
    kind: "action",
    args: [],
    result: "array"
  },
  {
    path: "/webrtc/<UUID>:event",
    kind: "signal",
    args: ["real", "object"]
  },
  {
    path: "/webrtc/<UUID>:gaze",
    kind: "signal",
    args: ["real", "object"]
  },
  {
    path: "/webrtc/<UUID>:sync-port",
    kind: "signal",
    args: ["real", "object"]
  },
  {
    path: "/webrtc/<UUID>:imu",
    kind: "signal",
    args: ["real", "object"]
  },
  {
    path: "/webrtc/<UUID>:timed-out",
    kind: "signal",
    args: []
  },
  {
    path: "/webrtc/<UUID>:new-ice-candidate",
    kind: "signal",
    args: ["int", "string"]
  }
]);

// src/integrations/tobii-glasses3/wire.ts
function g3Integer(value, min, max) {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new Glasses3Error("input");
  return value;
}
function g3Object(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}
function g3Text(v) {
  if (typeof v !== "string" || !v.length || v.length > 1024 || /[\x00-\x1f\x7f]/.test(v))
    throw new Glasses3Error("input");
}
function g3Parse(text, max) {
  if (typeof text !== "string") throw new Glasses3Error("format");
  let bytes;
  try {
    bytes = utf8Length(text);
  } catch {
    throw new Glasses3Error("format");
  }
  if (text.length > max || bytes > max) throw new Glasses3Error("capacity");
  const v = parseBoundedJson(
    text,
    32768,
    32,
    (code) => new Glasses3Error(code)
  );
  if (!g3Object(v)) throw new Glasses3Error("format");
  return v;
}
var entries = glasses3Protocol;
var staticEntries = new Map(
  entries.filter((e) => !e.path.includes("<")).map((e) => [e.path, e])
);
function pattern(p) {
  return new RegExp(
    "^" + p.split(/(<UUID>|<SerialNumber>)/).map(
      (p2) => p2 === "<UUID>" ? "[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}" : p2 === "<SerialNumber>" ? "[A-Za-z0-9_-]{1,128}" : p2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    ).join("") + "$"
  );
}
var dynamic = entries.filter((e) => e.path.includes("<")).map((e) => ({ entry: e, pattern: pattern(e.path) }));
var objects = glasses3Objects.map((p) => pattern(p));
function g3Entry(path, kind) {
  g3Text(path);
  const e = staticEntries.get(path) ?? dynamic.find((e2) => e2.pattern.test(path))?.entry;
  if (!e || e.kind !== kind) throw new Glasses3Error("input");
  return e;
}
function g3ObjectPath(path) {
  g3Text(path);
  if (!objects.some((p) => p.test(path))) throw new Glasses3Error("input");
}
function g3Value(type, value, nullable = false) {
  if (value === null && (nullable || type === null)) return;
  const valid = type === "string" || type === "bytes" || type === "enum" ? typeof value === "string" : type === "boolean" ? typeof value === "boolean" : type === "int" ? Number.isSafeInteger(value) : type === "real" ? typeof value === "number" && Number.isFinite(value) : type === "array" ? Array.isArray(value) : type === "object" ? g3Object(value) : false;
  if (!valid) throw new Glasses3Error("format");
}
function g3Args(entry, args) {
  if (!Array.isArray(args) || args.length !== entry.args.length)
    throw new Glasses3Error("format");
  args.forEach(
    (v, i) => g3Value(entry.args[i], v, entry.path.endsWith("!meta-insert") && i === 1)
  );
}
function g3Action(entry, value) {
  g3Value(entry.result, value, entry.path.endsWith("!meta-lookup"));
  if (entry.path.endsWith("!meta-keys") && (!Array.isArray(value) || value.some((v) => typeof v !== "string")))
    throw new Glasses3Error("format");
  if (entry.path === "/system!available-gaze-frequencies" && (!Array.isArray(value) || value.some((v) => !Number.isSafeInteger(v) || v <= 0)))
    throw new Glasses3Error("format");
}
function vector(value, length) {
  if (value === void 0 || value === null) return;
  if (!Array.isArray(value) || value.length !== length || value.some(
    (v) => v !== null && (typeof v !== "number" || !Number.isFinite(v))
  ))
    throw new Glasses3Error("format");
}
function g3Sensor(kind, data) {
  if (!g3Object(data)) throw new Glasses3Error("format");
  if (kind === "gaze") {
    vector(data.gaze2d, 2);
    vector(data.gaze3d, 3);
    for (const name of ["eyeleft", "eyeright"]) {
      const eye = data[name];
      if (eye === void 0 || eye === null) continue;
      if (!g3Object(eye)) throw new Glasses3Error("format");
      vector(eye.gazeorigin, 3);
      vector(eye.gazedirection, 3);
      if (eye.pupildiameter !== void 0)
        g3Value("real", eye.pupildiameter, true);
    }
  }
  if (kind === "imu")
    for (const k of ["accelerometer", "gyroscope", "magnetometer"])
      vector(data[k], 3);
  if (kind === "event") {
    g3Value("string", data.tag);
    if (!Object.hasOwn(data, "object")) throw new Glasses3Error("format");
  }
  if (kind === "sync-port") {
    g3Value("string", data.direction);
    g3Value("int", data.value);
  }
}
function g3Signal(entry, value) {
  g3Args(entry, value);
  if (entry.path.startsWith("/rudimentary:") && entry.path !== "/rudimentary:scene")
    g3Sensor(entry.path.split(":")[1], value[1]);
}
function g3Property(entry, value) {
  g3Value(entry.type, value, entry.nullable);
  if (entry.path.startsWith("/rudimentary.") && entry.path.endsWith("-sample")) {
    if (!g3Object(value)) throw new Glasses3Error("format");
    const kind = entry.path.slice("/rudimentary.".length, -"-sample".length);
    if (value.type !== (kind === "sync-port" ? "syncport" : kind))
      throw new Glasses3Error("format");
    g3Value("real", value.timestamp);
    g3Sensor(kind, value.data);
  }
}

// src/integrations/tobii-glasses3/client.ts
var sockets = /* @__PURE__ */ new WeakSet();
async function connectGlasses3(input) {
  const options = { ...input }, timeout = g3Integer(options.timeoutMs ?? 5e3, 1, 12e4), closeTimeout = g3Integer(options.closeTimeoutMs ?? 2e3, 1, 3e4), maxBytes = g3Integer(options.maxMessageBytes ?? 1048576, 256, 8388608), maxPending = g3Integer(options.maxPendingRequests ?? 16, 1, 128), maxSubs = g3Integer(options.maxSubscriptions ?? 32, 1, 128), maxSend = g3Integer(options.maxSendBytes ?? 65536, 256, 1048576), maxFlight = g3Integer(options.maxInFlightSignals ?? 64, 1, 256), maxFlightBytes = g3Integer(
    options.maxInFlightSignalBytes ?? 8388608,
    1024,
    67108864
  );
  let url;
  try {
    url = new URL(options.url);
  } catch {
    throw new Glasses3Error("input");
  }
  if (!["ws:", "wss:"].includes(url.protocol) || url.username || url.password || url.search || url.hash || !url.hostname)
    throw new Glasses3Error("input");
  if (options.signal?.aborted) throw new Glasses3Error("aborted");
  const factory = options.socketFactory ?? ((url2, protocol) => new WebSocket(url2, protocol)), socket = factory(url.href, "g3api");
  if (!socket || typeof socket !== "object" || sockets.has(socket) || socket.readyState !== 0 || socket.url !== url.href || typeof socket.send !== "function" || typeof socket.close !== "function" || typeof socket.addEventListener !== "function" || typeof socket.removeEventListener !== "function")
    throw new Glasses3Error("ownership");
  sockets.add(socket);
  let closed = false, opened = false, nextId = 0, ignored = 0, inFlight = 0, inFlightBytes = 0, httpPending = 0, closing, closeResolve, closeTimer;
  const life = new AbortController(), failures = /* @__PURE__ */ new Set(), pending = /* @__PURE__ */ new Map(), subscriptions = /* @__PURE__ */ new Map(), paths = /* @__PURE__ */ new Set();
  let openResolve, openReject;
  const ready = new Promise((a, b) => {
    openResolve = a;
    openReject = b;
  });
  const cleanupPending = (p) => {
    clearTimeout(p.timer);
    if (p.abort) p.signal?.removeEventListener("abort", p.abort);
  };
  const cleanListeners = () => {
    socket.removeEventListener("open", onOpen);
    socket.removeEventListener("message", onMessage);
    socket.removeEventListener("error", onError);
    socket.removeEventListener("close", onClose);
    options.signal?.removeEventListener("abort", onAbort);
  };
  function finish(forced) {
    if (closeTimer) clearTimeout(closeTimer);
    cleanListeners();
    closeResolve?.({ forced });
  }
  function closeWith(error) {
    if (closing) return closing;
    closed = true;
    life.abort();
    clearTimeout(openTimer);
    openReject(error);
    for (const p of pending.values()) {
      cleanupPending(p);
      p.reject(error);
    }
    pending.clear();
    subscriptions.clear();
    paths.clear();
    failures.clear();
    closing = new Promise((resolve) => {
      closeResolve = resolve;
    });
    if (socket.readyState === 3) finish(false);
    else {
      closeTimer = setTimeout(() => {
        socket.removeEventListener("message", onMessage);
        socket.removeEventListener("error", onError);
        options.signal?.removeEventListener("abort", onAbort);
        closeResolve?.({ forced: true });
      }, closeTimeout);
      try {
        socket.close(1e3);
      } catch {
      }
    }
    return closing;
  }
  function fail(error) {
    const e = error instanceof Glasses3Error ? error : new Glasses3Error("transport");
    for (const cb of [...failures]) {
      try {
        cb(e);
      } catch {
      }
    }
    void closeWith(e);
  }
  function onOpen() {
    if (closed) {
      try {
        socket.close(1e3);
      } catch {
      }
      return;
    }
    if (socket.protocol !== "g3api") {
      fail(new Glasses3Error("transport"));
      return;
    }
    opened = true;
    clearTimeout(openTimer);
    openResolve();
  }
  function onError() {
    fail(new Glasses3Error("transport"));
  }
  function onClose() {
    if (!closed) fail(new Glasses3Error("closed"));
    finish(false);
  }
  function onAbort() {
    fail(new Glasses3Error("aborted"));
  }
  function onMessage(event) {
    if (closed) return;
    try {
      const raw = g3Parse(event.data, maxBytes), text = event.data;
      if (Object.hasOwn(raw, "id")) {
        const id = raw.id;
        if (!Number.isSafeInteger(id) || typeof id !== "number" || id < 1 || id > nextId)
          throw new Glasses3Error("format");
        const p = pending.get(id);
        if (!p) {
          ignored++;
          return;
        }
        pending.delete(id);
        cleanupPending(p);
        if (Object.hasOwn(raw, "signal") || Object.hasOwn(raw, "body") && Object.hasOwn(raw, "error")) {
          p.reject(new Glasses3Error("format"));
          throw new Glasses3Error("format");
        }
        if (Object.hasOwn(raw, "error")) {
          if (!Number.isSafeInteger(raw.error) || typeof raw.error !== "number" || typeof raw.message !== "string") {
            p.reject(new Glasses3Error("format"));
            throw new Glasses3Error("format");
          }
          p.reject(
            new Glasses3Error("remote", {
              code: raw.error,
              message: raw.message
            })
          );
          return;
        }
        if (!Object.hasOwn(raw, "body")) {
          p.reject(new Glasses3Error("format"));
          throw new Glasses3Error("format");
        }
        try {
          p.validate(raw.body);
          p.accepted?.(raw.body);
          p.resolve({ data: raw.body, raw, text });
        } catch (e) {
          p.reject(e);
          throw e;
        }
      } else if (Object.hasOwn(raw, "signal") && Object.hasOwn(raw, "body")) {
        const id = raw.signal;
        if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 0)
          throw new Glasses3Error("format");
        const sub = subscriptions.get(id);
        if (!sub) {
          ignored++;
          return;
        }
        const e = g3Entry(sub.path, "signal");
        g3Signal(e, raw.body);
        const signalBytes = text.length * 8 + 1024;
        if (inFlight >= maxFlight || inFlightBytes + signalBytes > maxFlightBytes)
          throw new Glasses3Error("capacity");
        inFlight++;
        inFlightBytes += signalBytes;
        let result;
        try {
          result = sub.handler({
            path: sub.path,
            signalId: id,
            body: raw.body,
            raw,
            text
          });
        } catch (e2) {
          inFlight--;
          inFlightBytes -= signalBytes;
          throw e2;
        }
        Promise.resolve(result).then(
          () => {
            inFlight--;
            inFlightBytes -= signalBytes;
          },
          (e2) => {
            inFlight--;
            inFlightBytes -= signalBytes;
            fail(e2);
          }
        );
      } else throw new Glasses3Error("format");
    } catch (e) {
      fail(e);
    }
  }
  const openTimer = setTimeout(
    () => fail(new Glasses3Error("deadline")),
    timeout
  );
  socket.addEventListener("open", onOpen);
  socket.addEventListener("message", onMessage);
  socket.addEventListener("error", onError);
  socket.addEventListener("close", onClose);
  options.signal?.addEventListener("abort", onAbort, { once: true });
  if (options.signal?.aborted) onAbort();
  try {
    await ready;
  } catch (e) {
    await closeWith(
      e instanceof Glasses3Error ? e : new Glasses3Error("transport")
    );
    throw e;
  }
  const request = (path, method, body, validate, signal, accepted) => {
    if (closed || !opened || socket.readyState !== 1)
      return Promise.reject(new Glasses3Error("closed"));
    if (signal?.aborted) return Promise.reject(new Glasses3Error("aborted"));
    if (pending.size + httpPending >= maxPending)
      return Promise.reject(new Glasses3Error("capacity"));
    const id = ++nextId;
    if (!Number.isSafeInteger(id))
      return Promise.reject(new Glasses3Error("capacity"));
    let text;
    try {
      text = JSON.stringify({
        path,
        method,
        id,
        ...method === "POST" ? { body } : {}
      });
      g3Parse(text, maxBytes);
      if (!Number.isFinite(socket.bufferedAmount) || socket.bufferedAmount < 0 || utf8Length(text) + socket.bufferedAmount > maxSend)
        throw new Glasses3Error("capacity");
    } catch (e) {
      return Promise.reject(e);
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => fail(new Glasses3Error("deadline")),
        timeout
      ), p = {
        resolve,
        reject,
        timer,
        validate,
        accepted,
        signal,
        abort: signal ? () => fail(new Glasses3Error("aborted")) : void 0
      };
      pending.set(id, p);
      if (p.abort) signal.addEventListener("abort", p.abort, { once: true });
      try {
        socket.send(text);
      } catch (e) {
        fail(e);
      }
    });
  };
  const http = async (path, signal) => {
    if (closed) throw new Glasses3Error("closed");
    if (signal?.aborted) throw new Glasses3Error("aborted");
    if (pending.size + httpPending >= maxPending)
      throw new Glasses3Error("capacity");
    httpPending++;
    const controller = new AbortController(), abort = () => controller.abort(), timer = setTimeout(abort, timeout);
    life.signal.addEventListener("abort", abort, { once: true });
    signal?.addEventListener("abort", abort, { once: true });
    try {
      const endpoint = new URL(path, url);
      endpoint.protocol = url.protocol === "wss:" ? "https:" : "http:";
      const response = await (options.fetch ?? globalThis.fetch)(endpoint, {
        signal: controller.signal,
        redirect: "error",
        credentials: "omit"
      });
      if (!response.ok) {
        await response.body?.cancel().catch(() => {
        });
        throw new Glasses3Error("remote", {
          code: response.status,
          message: response.statusText
        });
      }
      const reader = response.body?.getReader(), chunks = [];
      let total = 0;
      if (reader)
        try {
          for (; ; ) {
            const r = await reader.read();
            if (r.done) break;
            total += r.value.byteLength;
            if (total > maxBytes) throw new Glasses3Error("capacity");
            chunks.push(new Uint8Array(r.value));
          }
        } finally {
          await reader.cancel().catch(() => {
          });
          reader.releaseLock();
        }
      const data = new Uint8Array(total);
      let at = 0;
      for (const chunk of chunks) {
        data.set(chunk, at);
        at += chunk.byteLength;
      }
      return { data, contentType: response.headers.get("content-type") };
    } catch (e) {
      if (controller.signal.aborted)
        throw new Glasses3Error(
          signal?.aborted || life.signal.aborted ? "aborted" : "deadline"
        );
      throw e;
    } finally {
      httpPending--;
      clearTimeout(timer);
      life.signal.removeEventListener("abort", abort);
      signal?.removeEventListener("abort", abort);
    }
  };
  const client = {
    get closed() {
      return closed;
    },
    get: (path, opts) => {
      const e = g3Entry(path, "property");
      return request(
        path,
        "GET",
        void 0,
        (v) => g3Property(e, v),
        opts?.signal
      );
    },
    set: (path, value, opts) => {
      const e = g3Entry(path, "property");
      if (!e.writable) throw new Glasses3Error("input");
      g3Property(e, value);
      return request(
        path,
        "POST",
        value,
        (v) => g3Value("boolean", v),
        opts?.signal
      );
    },
    call: (path, args, opts) => {
      const e = g3Entry(path, "action");
      g3Args(e, args);
      return request(
        path,
        "POST",
        args,
        (v) => g3Action(e, v),
        opts?.signal
      );
    },
    async subscribe(path, handler, opts) {
      const e = g3Entry(path, "signal");
      if (typeof handler !== "function") throw new Glasses3Error("input");
      if (paths.has(path)) throw new Glasses3Error("busy");
      if (paths.size >= maxSubs) throw new Glasses3Error("capacity");
      paths.add(path);
      let signalId = -1;
      try {
        await request(
          path,
          "POST",
          null,
          (v) => {
            if (typeof v !== "number" || !Number.isSafeInteger(v) || v < 0 || subscriptions.has(v))
              throw new Glasses3Error("format");
          },
          opts?.signal,
          (v) => {
            signalId = v;
            subscriptions.set(signalId, {
              path,
              handler
            });
          }
        );
      } catch (err) {
        paths.delete(path);
        throw err;
      }
      let stopping;
      return {
        path,
        signalId,
        stop() {
          if (stopping) return stopping;
          subscriptions.delete(signalId);
          stopping = request(path, "POST", signalId, (v) => {
            g3Value("boolean", v);
            if (v !== true) throw new Glasses3Error("remote");
          }).then((r) => {
            paths.delete(path);
            return r;
          }).catch((error) => {
            fail(error);
            throw error;
          });
          return stopping;
        }
      };
    },
    async describe(path, opts) {
      g3ObjectPath(path);
      const result = await http("/rest" + path + "?help=true", opts?.signal), text = new TextDecoder("utf-8", { fatal: true }).decode(result.data), data = parseBoundedJson(
        text,
        32768,
        32,
        (code) => new Glasses3Error(code),
        { unsafeIntegers: "bigint" }
      );
      if (!g3Object(data) || !g3Object(data.properties) || !g3Object(data.actions) || !g3Object(data.signals) || !Array.isArray(data.children) || data.children.some((v) => typeof v !== "string"))
        throw new Glasses3Error("format");
      return { data, text };
    },
    downloadLogs: (opts) => http("/logs", opts?.signal),
    onFailure(cb) {
      if (closed) throw new Glasses3Error("closed");
      failures.add(cb);
      return () => failures.delete(cb);
    },
    stats: () => Object.freeze({
      pendingRequests: pending.size + httpPending,
      subscriptions: paths.size,
      inFlightSignals: inFlight,
      ignoredMessages: ignored
    }),
    close: () => closeWith(new Glasses3Error("closed"))
  };
  return Object.freeze(client);
}

// ../dynamic-signal-filter/dist/core/source.js
function createSource(source) {
  for (const key of ["targetUserId", "connectionId", "deviceId", "transport"]) {
    if (typeof source[key] !== "string" || !source[key].trim()) throw new TypeError(`Missing source ${key}`);
  }
  return Object.freeze({ targetUserId: source.targetUserId, connectionId: source.connectionId, deviceId: source.deviceId, transport: source.transport });
}

// src/api/types.ts
var healthGetters = {
  lipids: "getLipids",
  force: "getForce",
  torque: "getTorque",
  imaging: "getImaging",
  sleep: "getSleep",
  heartRate: "getHeartRate",
  hrv: "getHrv",
  ppg: "getPpg",
  nirs: "getNirs",
  ecg: "getEcg",
  eeg: "getEeg",
  eog: "getEog",
  gaze: "getGaze",
  pupil: "getPupil",
  video: "getVideo",
  audio: "getAudio",
  emg: "getEmg",
  accelerometer: "getAccelerometer",
  gyroscope: "getGyroscope",
  magnetometer: "getMagnetometer",
  pressure: "getPressure",
  eda: "getEda",
  steps: "getSteps",
  activity: "getActivity",
  nutrition: "getNutrition",
  hydration: "getHydration",
  glucose: "getGlucose",
  weight: "getWeight",
  temperature: "getTemperature",
  oxygenSaturation: "getOxygenSaturation",
  bloodPressure: "getBloodPressure",
  respiration: "getRespiration",
  bodyComposition: "getBodyComposition",
  power: "getPower",
  speed: "getSpeed",
  cadence: "getCadence",
  events: "getEvents",
  profile: "getProfile",
  devices: "getDevices"
};

// src/api/index.ts
function healthReady(session) {
  return { status: "ready", session };
}
function healthReading(data, raw = data, standard) {
  return { data, raw, ...standard === void 0 ? {} : { standard } };
}

// src/api/callback.ts
var LocalDeviceError = class extends Error {
  constructor(code) {
    super(`Local source ${code}`);
    this.code = code;
    this.name = "LocalDeviceError";
  }
  code;
};
var bound = (value, min, max) => {
  if (!Number.isSafeInteger(value) || value < min || value > max)
    throw new RangeError("Invalid local buffer bounds");
  return value;
};
function callbackDevice(options) {
  options = { ...options };
  const capacity = bound(options.maxBufferedReadings ?? 4, 1, 64), byteLimit = bound(options.maxBufferedBytes ?? 1048576, 1, 67108864);
  if (typeof options.connect !== "function" || typeof options.retainedBytes !== "function" || !options.routes || options.bufferWhileIdle !== void 0 && typeof options.bufferWhileIdle !== "boolean")
    throw new TypeError("Invalid callback source");
  const routes = /* @__PURE__ */ new Map();
  for (const [metric, route] of Object.entries(options.routes)) {
    if (!Object.hasOwn(healthGetters, metric) || !route || typeof route.select !== "function" || route.start !== void 0 && typeof route.start !== "function" || route.stop !== void 0 && typeof route.stop !== "function")
      throw new TypeError("Invalid local route");
    routes.set(metric, Object.freeze({ ...route }));
  }
  if (!routes.size) throw new TypeError("At least one local metric is required");
  let current, opening = false;
  const stats = (s) => Object.freeze({
    retainedReadings: s ? s.count + (s.held ? 1 : 0) : 0,
    retainedBytes: s?.bytes ?? 0,
    received: s?.received ?? 0,
    delivered: s?.delivered ?? 0,
    ignored: s?.ignored ?? 0,
    discarded: s?.discarded ?? 0
  });
  function release(s, entry) {
    if (entry) {
      s.bytes -= entry.bytes;
      entry.ack();
    }
  }
  function shift(s) {
    if (!s.count) return;
    const entry = s.entries[s.head];
    s.entries[s.head] = void 0;
    s.head = (s.head + 1) % capacity;
    s.count--;
    return entry;
  }
  function clear(s) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    while (s.count) {
      s.discarded++;
      release(s, shift(s));
    }
  }
  async function close(s, error = new LocalDeviceError("closed")) {
    if (s.closing) return s.closing;
    s.closed = true;
    s.error ??= error;
    s.closePending = true;
    s.closing = Promise.resolve().then(async () => {
      if (s.connection) s.lastClose = await s.connection.close();
    }).finally(() => {
      s.closePending = false;
    });
    s.wait?.reject(s.error);
    s.wait = void 0;
    clear(s);
    s.life.abort();
    return s.closing;
  }
  const fail = (s, error) => {
    void close(s, error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error")).catch(
      () => {
      }
    );
  };
  async function push(s, value) {
    if (s.closed) throw s.error ?? new LocalDeviceError("closed");
    s.received++;
    try {
      if (s.route && s.connection && s.route.select(value, s.connection) === void 0 || !s.route && options.bufferWhileIdle === false) {
        s.ignored++;
        return;
      }
      const bytes = bound(options.retainedBytes(value), 0, 67108864);
      if (s.count + (s.held ? 1 : 0) >= capacity || s.bytes + bytes > byteLimit)
        throw new LocalDeviceError("capacity");
      let ack;
      const credit = new Promise((resolve) => ack = resolve), entry = { value, bytes, ack };
      s.entries[(s.head + s.count) % capacity] = entry;
      s.count++;
      s.bytes += bytes;
      s.wait?.resolve();
      s.wait = void 0;
      await credit;
    } catch (error) {
      fail(s, error);
      throw error instanceof LocalDeviceError ? error : new LocalDeviceError("source-error");
    }
  }
  async function take(s, route) {
    if (s.held) {
      release(s, s.held);
      s.held = void 0;
    }
    for (; ; ) {
      if (s.closed) throw s.error ?? new LocalDeviceError("closed");
      const entry = shift(s);
      if (entry) {
        let data;
        try {
          data = route.select(entry.value, s.connection);
          if (data && typeof data.then === "function")
            throw new LocalDeviceError("invalid-output");
        } catch (error) {
          release(s, entry);
          fail(s, error);
          throw error;
        }
        if (data === void 0) {
          s.ignored++;
          release(s, entry);
          continue;
        }
        s.held = entry;
        s.delivered++;
        return { entry, data };
      }
      await new Promise((resolve, reject) => s.wait = { resolve, reject });
    }
  }
  async function* consume(metric, _request, context) {
    const s = current, route = routes.get(metric);
    if (!s || s.closed || s.connection !== context.session || !route) throw new LocalDeviceError("closed");
    if (s.busy) throw new LocalDeviceError("busy");
    if (context.signal.aborted) throw new LocalDeviceError("aborted");
    s.busy = true;
    s.route = route;
    const aborted = () => fail(s, new LocalDeviceError("aborted"));
    context.signal.addEventListener("abort", aborted, { once: true });
    try {
      await route.start?.(s.connection);
      if (context.signal.aborted || s.closed) throw s.error ?? new LocalDeviceError("aborted");
      while (!s.closed) {
        const { entry, data } = await take(s, route);
        yield healthReading(data, entry.value);
      }
      if (s.error) throw s.error;
    } finally {
      try {
        if (!s.closed) s.lastStop = await route.stop?.(s.connection);
      } catch (error) {
        fail(s, error);
        throw error;
      } finally {
        context.signal.removeEventListener("abort", aborted);
        if (s.held) {
          release(s, s.held);
          s.held = void 0;
        }
        if (options.bufferWhileIdle === false) clear(s);
        s.route = void 0;
        s.busy = false;
      }
    }
  }
  const streams = {}, readers = {};
  for (const metric of routes.keys()) {
    streams[metric] = (request, context) => consume(metric, request, context);
    readers[healthGetters[metric]] = async (request, context) => {
      const iterator = consume(metric, request, context);
      try {
        const first = await iterator.next();
        if (first.done) throw new LocalDeviceError("closed");
        return first.value;
      } finally {
        await iterator.return(void 0);
      }
    };
  }
  const api = Object.freeze({
    connection() {
      if (!current?.connection || current.closed || current.connection.closed)
        throw new LocalDeviceError("closed");
      return current.connection;
    },
    bufferStats: () => stats(current),
    get lastStopResult() {
      return current?.lastStop;
    },
    get lastCloseResult() {
      return current?.lastClose;
    }
  });
  const definition = {
    id: options.id,
    transport: options.transport,
    ...readers,
    streams: Object.freeze(streams),
    api,
    async setup(input, context) {
      if (opening || current && (!current.closed || current.closePending))
        throw new LocalDeviceError("busy");
      opening = true;
      const s = {
        life: new AbortController(),
        closed: false,
        busy: false,
        closePending: false,
        entries: new Array(capacity),
        head: 0,
        count: 0,
        bytes: 0,
        received: 0,
        delivered: 0,
        ignored: 0,
        discarded: 0
      };
      current = s;
      const aborted = () => fail(s, new LocalDeviceError("aborted"));
      context.signal.addEventListener("abort", aborted, { once: true });
      try {
        if (context.signal.aborted) throw new LocalDeviceError("aborted");
        const connection = await options.connect(
          input,
          { push: (value) => push(s, value), fail: (error) => fail(s, error) },
          s.life.signal
        );
        if (s.closed || context.signal.aborted) {
          s.lastClose = await connection.close();
          throw s.error ?? new LocalDeviceError("aborted");
        }
        s.connection = connection;
        return healthReady(connection);
      } catch (error) {
        await close(s).catch(() => {
        });
        throw error;
      } finally {
        opening = false;
        context.signal.removeEventListener("abort", aborted);
      }
    },
    async disconnect(context) {
      const s = current;
      if (s && s.connection === context.session) await close(s);
    }
  };
  return Object.freeze(definition);
}

// src/integrations/tobii-glasses3/device.ts
var allMetrics = [
  "gaze",
  "pupil",
  "accelerometer",
  "gyroscope",
  "magnetometer",
  "events"
];
function glasses3Device(input) {
  const config = { ...input, source: createSource(input.source) }, metrics = Array.from(config.metrics ?? allMetrics);
  g3Text(config.serial);
  if (config.expectedFirmware !== void 0) g3Text(config.expectedFirmware);
  if (!metrics.length || metrics.length > allMetrics.length || new Set(metrics).size !== metrics.length || metrics.some((m) => !allMetrics.includes(m)))
    throw new Glasses3Error("input");
  const shared = (r) => ({
    source: r.source,
    sequence: r.sequence,
    timestamp: r.timestamp,
    clockId: r.clockId,
    metadata: r.metadata
  });
  const routes = {};
  for (const metric of metrics)
    routes[metric] = {
      start: (c) => c.start(
        metric === "gaze" || metric === "pupil" ? "gaze" : metric === "events" ? "events" : "imu"
      ),
      stop: (c) => c.stop(),
      select: (r) => {
        if (metric === "gaze" || metric === "pupil") {
          if (r.kind !== "gaze") return;
          const data2 = r.native.body[1];
          return metric === "gaze" ? { ...data2, ...shared(r) } : {
            ...shared(r),
            left: data2.eyeleft === null ? null : data2.eyeleft?.pupildiameter,
            right: data2.eyeright === null ? null : data2.eyeright?.pupildiameter,
            unit: "unknown"
          };
        }
        if (metric === "events") {
          if (r.kind !== "event" && r.kind !== "sync-port") return;
          const data2 = r.native.body[1];
          return {
            data: {
              events: [
                {
                  clock: {
                    kind: "device",
                    value: r.timestamp,
                    unit: "s",
                    clockId: r.clockId
                  },
                  code: {
                    system: r.kind === "event" ? "Tobii-Glasses3-event" : "Tobii-Glasses3-sync",
                    value: r.kind === "event" ? data2.tag : data2.value
                  },
                  ...r.kind === "sync-port" ? { channel: data2.direction } : {}
                }
              ]
            },
            raw: [r],
            done: false
          };
        }
        if (r.kind !== "imu") return;
        const data = r.native.body[1];
        if (data[metric] === void 0) return;
        return {
          ...shared(r),
          kind: metric,
          values: data[metric],
          unit: "unknown",
          coordinateFrame: "native-unmodified"
        };
      }
    };
  return callbackDevice({
    id: "tobii-glasses3",
    transport: "websocket",
    bufferWhileIdle: false,
    maxBufferedReadings: config.maxBufferedReadings,
    maxBufferedBytes: config.maxBufferedBytes,
    retainedBytes: (r) => r.native.text.length * 8 + 4096,
    routes,
    connect: async (_input, callbacks, signal) => {
      const client = await connectGlasses3({ ...config, signal });
      try {
        const serial = (await client.get("/system.recording-unit-serial")).data, firmware = (await client.get("/system.version")).data, frequency = (await client.get("/settings.gaze-frequency")).data;
        if (serial !== config.serial || typeof firmware !== "string" || config.expectedFirmware !== void 0 && firmware !== config.expectedFirmware || !Number.isFinite(frequency) || frequency <= 0)
          throw new Glasses3Error("identity");
        const metadata = Object.freeze({
          serial,
          firmware,
          configuredGazeFrequencyHz: frequency,
          clock: "native-rudimentary-seconds-no-utc",
          coordinateFrame: "native-unmodified"
        });
        let lastCloseResult;
        let sequence = 0, subs = [], timer, active = false, closed = false, starting = false;
        const failure = (e) => callbacks.fail(e), detach = client.onFailure(failure), clear = () => {
          if (timer) clearTimeout(timer);
          timer = void 0;
        };
        const receive = (native) => {
          const timestamp = native.body[0];
          if (typeof timestamp !== "number") throw new Glasses3Error("format");
          const kind = native.path.slice(
            "/rudimentary:".length
          );
          return callbacks.push(
            Object.freeze({
              source: config.source,
              sequence: sequence++,
              timestamp,
              clockId: `glasses3:${encodeURIComponent(config.serial)}:${config.source.connectionId}:rudimentary`,
              kind,
              native,
              metadata
            })
          );
        };
        const keep = async () => {
          if (!active || closed) return;
          const r = await client.call("/rudimentary!keepalive", []);
          if (r.data !== true) throw new Glasses3Error("remote");
          if (active && !closed)
            timer = setTimeout(() => void keep().catch(failure), 5e3);
        };
        const c = {
          client,
          metadata,
          get lastCloseResult() {
            return lastCloseResult;
          },
          get closed() {
            return closed || client.closed;
          },
          async start(kind) {
            if (closed || client.closed) throw new Glasses3Error("closed");
            if (active || starting) throw new Glasses3Error("busy");
            starting = true;
            active = true;
            try {
              const paths = kind === "events" ? ["/rudimentary:event", "/rudimentary:sync-port"] : kind === "gaze" ? ["/rudimentary:gaze"] : ["/rudimentary:imu"];
              for (const p of paths)
                subs.push(await client.subscribe(p, receive));
              await keep();
            } catch (e) {
              failure(e);
              throw e;
            } finally {
              starting = false;
            }
          },
          async stop() {
            active = false;
            clear();
            const selected = subs;
            subs = [];
            for (const sub of selected) await sub.stop();
          },
          async close() {
            closed = true;
            active = false;
            clear();
            detach();
            subs = [];
            lastCloseResult = await client.close();
          }
        };
        return c;
      } catch (e) {
        await client.close();
        throw e;
      }
    }
  });
}
export {
  Glasses3Error,
  connectGlasses3,
  glasses3Device,
  glasses3Objects,
  glasses3Protocol
};
