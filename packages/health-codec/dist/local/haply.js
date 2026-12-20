// src/local/haptics-request.ts
function hapticsFields(input, keys, error) {
  if (!input || typeof input !== "object" || ![Object.prototype, null].includes(Object.getPrototypeOf(input)))
    throw error();
  const out = /* @__PURE__ */ Object.create(null);
  for (const key of Reflect.ownKeys(input)) {
    const d = Object.getOwnPropertyDescriptor(input, key);
    if (typeof key !== "string" || !keys.includes(key) || !d.enumerable || !("value" in d))
      throw error();
    out[key] = d.value;
  }
  return out;
}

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

// src/local/native-record.ts
var typed = Object.getPrototypeOf(Uint8Array.prototype);
var get = (key) => Object.getOwnPropertyDescriptor(typed, key).get;
var lengthOf = get("length");
var bufferOf = get("buffer");
var bytesOf = get("byteLength");
var constructors = [
  Int8Array,
  Uint8Array,
  Uint8ClampedArray,
  Int16Array,
  Uint16Array,
  Int32Array,
  Uint32Array,
  Float32Array,
  Float64Array,
  BigInt64Array,
  BigUint64Array
];
var arrays = new Map(
  constructors.map((Type) => [Type.prototype, Type])
);
function snapshotNativeRecord(input, limits2, fail2) {
  const { maxBytes, maxValues, maxDepth, maxArray } = limits2;
  let bytes = 0, values = 0;
  const active = /* @__PURE__ */ new Set();
  const charge = (n) => {
    bytes += n;
    if (bytes > maxBytes) fail2("capacity");
  };
  const textBytes = (s) => {
    try {
      return utf8Length(s);
    } catch {
      return fail2("format");
    }
  };
  function copy(v, depth) {
    if (++values > maxValues || depth > maxDepth) return fail2("capacity");
    if (v === null || v === void 0 || typeof v === "boolean" || typeof v === "number") {
      charge(8);
      return v;
    }
    if (typeof v === "string") {
      charge(16 + textBytes(v));
      return v;
    }
    if (typeof v === "bigint") {
      const s = String(v);
      charge(16 + s.length);
      return v;
    }
    if (typeof v !== "object" || active.has(v)) return fail2("format");
    const proto = Object.getPrototypeOf(v), Type = arrays.get(proto);
    if (Type && ArrayBuffer.isView(v)) {
      const buffer = bufferOf.call(v), length = lengthOf.call(v);
      if (!(buffer instanceof ArrayBuffer)) return fail2("format");
      if (length > maxArray || values + length > maxValues)
        return fail2("capacity");
      values += length;
      charge(32 + bytesOf.call(v));
      const out2 = new Type(length);
      new Uint8Array(out2.buffer).set(
        new Uint8Array(
          buffer,
          Object.getOwnPropertyDescriptor(typed, "byteOffset").get.call(v),
          bytesOf.call(v)
        )
      );
      if (Reflect.ownKeys(v).some(
        (k) => typeof k !== "string" || !/^(0|[1-9][0-9]*)$/.test(k)
      ))
        return fail2("format");
      return out2;
    }
    const array = Array.isArray(v);
    if (!array && proto !== Object.prototype && proto !== null)
      return fail2("format");
    const keys = Reflect.ownKeys(v);
    if (array && v.length > maxArray) return fail2("capacity");
    if (array && keys.length !== v.length + 1) return fail2("format");
    if (keys.length > maxValues - values) return fail2("capacity");
    charge(32);
    active.add(v);
    const out = array ? [] : /* @__PURE__ */ Object.create(null);
    for (const k of keys) {
      if (array && k === "length") continue;
      if (typeof k !== "string" || ["__proto__", "prototype", "constructor"].includes(k))
        return fail2("format");
      if (array && !/^(0|[1-9][0-9]*)$/.test(k)) return fail2("format");
      const d = Object.getOwnPropertyDescriptor(v, k);
      if (!d.enumerable || !("value" in d)) return fail2("format");
      charge(16 + textBytes(k));
      out[k] = copy(d.value, depth + 1);
    }
    active.delete(v);
    return Object.freeze(out);
  }
  return { value: copy(input, 0), bytes, values };
}

// src/files/json.ts
function parseBoundedJson(text, maxValues, maxDepth, error, options) {
  let at = 0, count = 0;
  const fail2 = () => {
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
          return fail2();
        }
      }
      if (!escaped && c === "\\") escaped = true;
      else escaped = false;
    }
    return fail2();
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
      const object2 = c === "{", result = object2 ? /* @__PURE__ */ Object.create(null) : [];
      at++;
      ws();
      if (text[at] === (object2 ? "}" : "]")) {
        at++;
        return Object.freeze(result);
      }
      while (true) {
        if (object2) {
          if (text[at] !== '"') return fail2();
          charge();
          const k = string();
          ws();
          if (text[at++] !== ":" || Object.hasOwn(result, k)) return fail2();
          result[k] = read(depth + 1);
        } else result.push(read(depth + 1));
        ws();
        const next = text[at++];
        if (next === (object2 ? "}" : "]")) return Object.freeze(result);
        if (next !== ",") return fail2();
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
    if (!m) return fail2();
    at = numeric.lastIndex;
    const n = Number(m[0]);
    if (!Number.isFinite(n) || Number.isInteger(n) && !Number.isSafeInteger(n) && options?.unsafeIntegers !== "number") {
      if (options?.unsafeIntegers === "bigint" && /^-?\d+$/.test(m[0])) {
        if (m[0].length > 4096) throw error("capacity");
        return BigInt(m[0]);
      }
      return fail2();
    }
    const [mantissa, exponent = "0"] = m[0].toLowerCase().split("e"), digits = mantissa.replace("-", "").replace(".", ""), scale = Number(exponent) - (mantissa.split(".")[1]?.length ?? 0);
    if (Number.isInteger(n) && scale < 0) {
      const tail = -scale;
      if (tail > digits.length ? !/^0+$/.test(digits) : !/^0*$/.test(digits.slice(-tail)))
        return fail2();
    }
    return n;
  };
  const value = read(0);
  ws();
  if (at !== text.length) return fail2();
  return value;
}

// src/integrations/haply/error.ts
var HaplyError = class extends Error {
  constructor(code) {
    super("Haply protocol: " + code);
    this.code = code;
    this.name = "HaplyError";
  }
  code;
};

// src/integrations/haply/input.ts
var fail = (code) => {
  throw new HaplyError(code);
};
var fields = (v, keys) => hapticsFields(v, keys, () => new HaplyError("input"));
var bound = (v, d, max) => {
  const n = v === void 0 ? d : v;
  return typeof n === "number" && Number.isSafeInteger(n) && n >= 1 && n <= max ? n : fail("input");
};
function limits(input = {}) {
  const o = fields(input, ["maxBytes", "maxValues", "maxDepth", "maxValidationSteps"]);
  return { maxBytes: bound(o.maxBytes, 1048576, 16777216), maxValues: bound(o.maxValues, 65536, 1048576), maxDepth: bound(o.maxDepth, 32, 128), maxValidationSteps: bound(o.maxValidationSteps, 1048576, 16777216) };
}
var prototype = Object.getPrototypeOf(Uint8Array.prototype);
var intrinsic = (key) => Object.getOwnPropertyDescriptor(prototype, key).get;
var tag = intrinsic(Symbol.toStringTag);
var bufferOf2 = intrinsic("buffer");
var offsetOf = intrinsic("byteOffset");
var sizeOf = intrinsic("byteLength");
var encoder = new TextEncoder();
var decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
function readMessage(input, o) {
  let bytes, text;
  if (typeof input === "string") {
    let size;
    try {
      size = utf8Length(input);
    } catch {
      return fail("format");
    }
    if (size > o.maxBytes) return fail("capacity");
    bytes = encoder.encode(input);
    text = input;
  } else {
    try {
      if (tag.call(input) !== "Uint8Array") return fail("input");
      const buffer = bufferOf2.call(input);
      if (!(buffer instanceof ArrayBuffer)) return fail("input");
      const size = sizeOf.call(input);
      if (size > o.maxBytes) return fail("capacity");
      bytes = new Uint8Array(new Uint8Array(buffer, offsetOf.call(input), size));
      text = decoder.decode(bytes);
    } catch (e) {
      if (e instanceof HaplyError) throw e;
      return fail("format");
    }
  }
  const packet = parseBoundedJson(text, o.maxValues, o.maxDepth, (code) => new HaplyError(code));
  return Object.freeze({ bytes, text, packet });
}
function ownJson(input, o) {
  const value = snapshotNativeRecord(input, { maxBytes: o.maxBytes * 8, maxValues: o.maxValues, maxDepth: o.maxDepth, maxArray: o.maxValues }, fail).value;
  function json(v) {
    if (v === null || typeof v === "string" || typeof v === "boolean") return;
    if (typeof v === "number") {
      if (!Number.isFinite(v) || Number.isInteger(v) && !Number.isSafeInteger(v)) fail("format");
      return;
    }
    if (!v || typeof v !== "object" || ArrayBuffer.isView(v)) return fail("format");
    for (const item of Object.values(v)) json(item);
  }
  json(value);
  return value;
}
function stringify(value, o) {
  function encode(v) {
    if (v === null) return "null";
    if (typeof v === "number") return Object.is(v, -0) ? "-0" : String(v);
    if (typeof v === "string" || typeof v === "boolean") return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(encode).join(",") + "]";
    return "{" + Object.entries(v).map(([k, x]) => JSON.stringify(k) + ":" + encode(x)).join(",") + "}";
  }
  const text = encode(value);
  if (utf8Length(text) > o.maxBytes) return fail("capacity");
  return text;
}
function object(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v) ? v : fail("format");
}
function identifier(v) {
  return typeof v === "string" && v.length > 0 && v.length <= 1024 && !/[\x00-\x1f\x7f]/.test(v) ? v : fail("format");
}

// src/integrations/haply/ws-schema.ts
var wsSchemas = {
  "InitialInventoryPayload": {
    "type": "object",
    "properties": {
      "session_id": {
        "type": "integer",
        "format": "uint32"
      },
      "inverse3": {
        "type": "array",
        "items": {
          "ref": "Inverse3InitialInventory"
        }
      },
      "verse_grip": {
        "type": "array",
        "items": {
          "ref": "VerseGripInitialInventory"
        }
      },
      "wireless_verse_grip": {
        "type": "array",
        "items": {
          "ref": "WirelessVerseGripInitialInventory"
        }
      },
      "custom_verse_grip": {
        "type": "array",
        "items": {
          "ref": "CustomVerseGripInitialInventory"
        }
      }
    }
  },
  "StateUpdatePayload": {
    "type": "object",
    "properties": {
      "session_id": {
        "type": "integer",
        "format": "uint32"
      },
      "inverse3": {
        "type": "array",
        "items": {
          "ref": "Inverse3StateUpdate"
        }
      },
      "verse_grip": {
        "type": "array",
        "items": {
          "ref": "VerseGripStateUpdate"
        }
      },
      "wireless_verse_grip": {
        "type": "array",
        "items": {
          "ref": "WirelessVerseGripStateUpdate"
        }
      },
      "custom_verse_grip": {
        "type": "array",
        "items": {
          "ref": "CustomVerseGripStateUpdate"
        }
      }
    }
  },
  "ClientCommandPayload": {
    "type": "object",
    "properties": {
      "session_id": {
        "type": "integer",
        "format": "uint32"
      },
      "session": {
        "ref": "SessionCommands"
      },
      "inverse3": {
        "type": "array",
        "items": {
          "ref": "Inverse3DeviceCommand"
        }
      },
      "verse_grip": {
        "type": "array",
        "items": {
          "ref": "VerseGripDeviceCommand"
        }
      },
      "wireless_verse_grip": {
        "type": "array",
        "items": {
          "ref": "WirelessVerseGripDeviceCommand"
        }
      }
    }
  },
  "SessionCommands": {
    "type": "object",
    "properties": {
      "force_render_full_state": {
        "type": "object",
        "properties": {
          "execute": {
            "type": "boolean"
          }
        }
      },
      "set_transform": {
        "type": "object",
        "properties": {
          "transform": {
            "ref": "Transform"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "configure": {
        "ref": "SessionConfigure"
      }
    }
  },
  "SessionConfigure": {
    "type": "object",
    "properties": {
      "profile": {
        "type": "object",
        "properties": {
          "name": {
            "type": "string"
          },
          "required_version": {
            "type": "string"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          },
          "execute": {
            "type": "boolean"
          }
        }
      }
    }
  },
  "Inverse3DeviceCommand": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "configure": {
        "ref": "Inverse3Configure"
      },
      "commands": {
        "ref": "Inverse3Commands"
      }
    }
  },
  "Inverse3Configure": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object",
        "properties": {
          "preset": {
            "type": "string",
            "enum": [
              "device_defaults",
              "arm_front",
              "arm_front_centered",
              "led_front",
              "led_front_centered",
              "custom"
            ]
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "mount": {
        "type": "object",
        "properties": {
          "transform": {
            "ref": "Transform"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "damping": {
        "type": "object",
        "properties": {
          "scalar": {
            "type": "number",
            "format": "float"
          },
          "vector": {
            "ref": "Vec3"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "force_gate": {
        "type": "object",
        "properties": {
          "gain": {
            "type": "number",
            "format": "float"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "navigation": {
        "ref": "NavigationConfigureCommand"
      }
    }
  },
  "NavigationConfigureCommand": {
    "type": "object",
    "properties": {
      "execute": {
        "type": "boolean"
      },
      "mode": {
        "ref": "NavigationMode"
      },
      "bubble": {
        "ref": "BubbleNavigationSettings"
      }
    },
    "required": [
      "mode"
    ]
  },
  "SdfShape": {
    "type": "object",
    "properties": {
      "primitive": {
        "type": "string"
      },
      "parameters": {
        "type": "object",
        "additionalProperties": true
      }
    }
  },
  "BubbleCenterSettings": {
    "type": "object",
    "properties": {
      "position": {
        "ref": "Vec3"
      },
      "relative": {
        "type": "boolean"
      },
      "follow": {
        "type": "boolean"
      },
      "speed": {
        "type": "number",
        "format": "float",
        "minimum": 0
      }
    }
  },
  "CollisionDetectionSettings": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      },
      "force_threshold": {
        "type": "number",
        "format": "float"
      },
      "inflate_ratio": {
        "type": "number",
        "format": "float"
      },
      "exit_ratio": {
        "type": "number",
        "format": "float",
        "exclusiveMinimum": 0,
        "maximum": 1
      }
    }
  },
  "BubbleNavigationSettings": {
    "type": "object",
    "properties": {
      "center": {
        "ref": "BubbleCenterSettings"
      },
      "shape": {
        "ref": "SdfShape"
      },
      "velocity_zone_width": {
        "type": "number",
        "format": "float"
      },
      "max_velocity": {
        "type": "number",
        "format": "float"
      },
      "velocity_ease": {
        "type": "string"
      },
      "reset_velocity_on_entry": {
        "type": "boolean"
      },
      "bump_width": {
        "type": "number",
        "format": "float"
      },
      "bump_stiffness": {
        "type": "number",
        "format": "float"
      },
      "spring_inner": {
        "type": "number",
        "format": "float"
      },
      "spring_surface": {
        "type": "number",
        "format": "float"
      },
      "spring_outer": {
        "type": "number",
        "format": "float"
      },
      "wall_stiffness": {
        "type": "number",
        "format": "float"
      },
      "damping_inner": {
        "type": "number",
        "format": "float"
      },
      "damping_surface": {
        "type": "number",
        "format": "float"
      },
      "damping_outer": {
        "type": "number",
        "format": "float"
      },
      "rotation_enabled": {
        "type": "boolean"
      },
      "scale_enabled": {
        "type": "boolean"
      },
      "collision_detection": {
        "ref": "CollisionDetectionSettings"
      }
    }
  },
  "NavigationMode": {
    "type": "string",
    "enum": [
      "disabled",
      "bubble"
    ]
  },
  "NavigationConfigOutput": {
    "type": "object",
    "properties": {
      "bubble": {
        "ref": "BubbleNavigationSettings"
      }
    }
  },
  "NavigationStateOutput": {
    "type": "object",
    "properties": {
      "bubble": {
        "type": "object",
        "properties": {
          "center": {
            "ref": "Vec3"
          },
          "collision_extra_inflate": {
            "type": "number",
            "format": "float"
          }
        }
      }
    }
  },
  "NavigationStatus": {
    "type": "object",
    "properties": {
      "mode": {
        "ref": "NavigationMode"
      }
    }
  },
  "NavigationStreamingOutput": {
    "type": "object",
    "properties": {
      "state": {
        "ref": "NavigationStateOutput"
      },
      "status": {
        "ref": "NavigationStatus"
      },
      "config": {
        "ref": "NavigationConfigOutput"
      }
    }
  },
  "Inverse3Commands": {
    "type": "object",
    "properties": {
      "set_cursor_force": {
        "type": "object",
        "properties": {
          "vector": {
            "ref": "Vec3"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "set_cursor_position": {
        "type": "object",
        "properties": {
          "position": {
            "ref": "Vec3"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "set_angular_torques": {
        "type": "object",
        "properties": {
          "torques": {
            "ref": "Vec3A"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "set_angular_position": {
        "type": "object",
        "properties": {
          "angles": {
            "ref": "Vec3A"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "set_transform": {
        "type": "object",
        "properties": {
          "transform": {
            "ref": "Transform"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "probe_position": {
        "type": "object",
        "properties": {
          "execute": {
            "type": "boolean"
          }
        }
      }
    }
  },
  "VerseGripDeviceCommand": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "configure": {
        "ref": "VerseGripConfigure"
      },
      "commands": {
        "type": "object",
        "properties": {
          "set_transform": {
            "type": "object",
            "properties": {
              "transform": {
                "ref": "Transform"
              },
              "execute": {
                "type": "boolean"
              }
            }
          },
          "probe_orientation": {
            "type": "object",
            "properties": {
              "execute": {
                "type": "boolean"
              }
            }
          }
        }
      }
    }
  },
  "VerseGripConfigure": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "object",
        "properties": {
          "preset": {
            "type": "string"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          },
          "execute": {
            "type": "boolean"
          }
        }
      },
      "mount": {
        "type": "object",
        "properties": {
          "transform": {
            "ref": "Transform"
          },
          "execute": {
            "type": "boolean"
          }
        }
      }
    }
  },
  "WirelessVerseGripDeviceCommand": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "configure": {
        "ref": "VerseGripConfigure"
      },
      "commands": {
        "type": "object",
        "properties": {
          "set_transform": {
            "type": "object",
            "properties": {
              "transform": {
                "ref": "Transform"
              },
              "execute": {
                "type": "boolean"
              }
            }
          },
          "set_extension_data": {
            "type": "object",
            "properties": {
              "extension_data": {
                "type": "array",
                "items": {
                  "type": "integer",
                  "minimum": 0,
                  "maximum": 255
                },
                "minItems": 20,
                "maxItems": 20
              },
              "execute": {
                "type": "boolean"
              }
            }
          },
          "probe_orientation": {
            "type": "object",
            "properties": {
              "execute": {
                "type": "boolean"
              }
            }
          }
        }
      }
    }
  },
  "Vec3": {
    "type": "object",
    "properties": {
      "x": {
        "type": "number",
        "format": "float"
      },
      "y": {
        "type": "number",
        "format": "float"
      },
      "z": {
        "type": "number",
        "format": "float"
      }
    }
  },
  "Vec3A": {
    "type": "object",
    "properties": {
      "a0": {
        "type": "number",
        "format": "float"
      },
      "a1": {
        "type": "number",
        "format": "float"
      },
      "a2": {
        "type": "number",
        "format": "float"
      }
    }
  },
  "Quat": {
    "type": "object",
    "properties": {
      "x": {
        "type": "number",
        "format": "float"
      },
      "y": {
        "type": "number",
        "format": "float"
      },
      "z": {
        "type": "number",
        "format": "float"
      },
      "w": {
        "type": "number",
        "format": "float"
      }
    }
  },
  "Transform": {
    "type": "object",
    "properties": {
      "position": {
        "ref": "Vec3"
      },
      "rotation": {
        "ref": "Quat"
      },
      "scale": {
        "ref": "Vec3"
      }
    }
  },
  "Inverse3InitialInventory": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "config": {
        "ref": "Inverse3Config"
      },
      "state": {
        "ref": "Inverse3State"
      },
      "status": {
        "ref": "Inverse3Status"
      }
    }
  },
  "VerseGripInitialInventory": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "config": {
        "ref": "VerseGripConfig"
      },
      "state": {
        "ref": "VerseGripState"
      },
      "status": {
        "ref": "VerseGripStatus"
      }
    }
  },
  "WirelessVerseGripInitialInventory": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "config": {
        "ref": "WirelessVerseGripConfig"
      },
      "state": {
        "oneOf": [
          {
            "ref": "WirelessVerseGripState"
          },
          {
            "ref": "RukoTranslatedState"
          },
          {
            "ref": "KingfisherTranslatedState"
          }
        ]
      },
      "status": {
        "ref": "WirelessVerseGripStatus"
      }
    }
  },
  "Inverse3StateUpdate": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "state": {
        "ref": "Inverse3State"
      },
      "status": {
        "ref": "Inverse3Status"
      }
    }
  },
  "VerseGripStateUpdate": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "state": {
        "ref": "VerseGripState"
      },
      "status": {
        "ref": "VerseGripStatus"
      }
    }
  },
  "WirelessVerseGripStateUpdate": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "state": {
        "oneOf": [
          {
            "ref": "WirelessVerseGripState"
          },
          {
            "ref": "RukoTranslatedState"
          },
          {
            "ref": "KingfisherTranslatedState"
          }
        ]
      },
      "status": {
        "ref": "WirelessVerseGripStatus"
      }
    }
  },
  "CustomVerseGripStateUpdate": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "state": {
        "ref": "RawExtendedState"
      },
      "status": {
        "ref": "WirelessVerseGripStatus"
      }
    }
  },
  "Inverse3Config": {
    "type": "object",
    "properties": {
      "type": {
        "type": "string"
      },
      "port": {
        "type": "string"
      },
      "device_info": {
        "type": "object",
        "properties": {
          "major_version": {
            "type": "integer"
          },
          "minor_version": {
            "type": "integer"
          },
          "id": {
            "type": "string"
          },
          "device_type": {
            "type": "integer"
          },
          "uuid": {
            "type": "string"
          }
        }
      },
      "extended_device_id": {
        "type": "string"
      },
      "extended_firmware_version": {
        "type": "string"
      },
      "gravity_compensation": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          },
          "scaling_factor": {
            "type": "number",
            "format": "float"
          }
        }
      },
      "handedness": {
        "type": "string",
        "enum": [
          "left",
          "right"
        ]
      },
      "streaming_mode": {
        "type": "string"
      },
      "torque_scaling": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          }
        }
      },
      "home_return": {
        "type": "object",
        "properties": {
          "enabled": {
            "type": "boolean"
          }
        }
      },
      "filters": {
        "type": "object",
        "properties": {
          "force_gate": {
            "type": "object",
            "properties": {
              "gain": {
                "type": "number",
                "format": "float"
              }
            }
          },
          "damping": {
            "type": "object",
            "properties": {
              "scalar": {
                "type": "number",
                "format": "float"
              }
            }
          }
        }
      },
      "preset": {
        "type": "string"
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          }
        }
      },
      "mount": {
        "ref": "Transform"
      },
      "navigation": {
        "ref": "NavigationConfigOutput"
      }
    }
  },
  "VerseGripConfig": {
    "type": "object",
    "properties": {
      "type": {
        "type": "string"
      },
      "port": {
        "type": "string"
      },
      "preset": {
        "type": "string"
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          }
        }
      },
      "mount": {
        "ref": "Transform"
      }
    }
  },
  "WirelessVerseGripConfig": {
    "type": "object",
    "properties": {
      "type": {
        "type": "string"
      },
      "sub_type": {
        "type": "string",
        "enum": [
          "stylus",
          "prototype",
          "ruko",
          "kingfisher"
        ]
      },
      "port": {
        "type": "string"
      },
      "major_version": {
        "type": "integer"
      },
      "minor_version": {
        "type": "integer"
      },
      "hardware_version": {
        "type": "integer"
      },
      "streaming_mode": {
        "type": "string"
      },
      "preset": {
        "type": "string"
      },
      "basis": {
        "type": "object",
        "properties": {
          "permutation": {
            "type": "string"
          }
        }
      },
      "mount": {
        "ref": "Transform"
      }
    }
  },
  "Inverse3State": {
    "type": "object",
    "properties": {
      "cursor_position": {
        "ref": "Vec3"
      },
      "cursor_velocity": {
        "ref": "Vec3"
      },
      "angular_position": {
        "ref": "Vec3A"
      },
      "angular_velocity": {
        "ref": "Vec3A"
      },
      "body_orientation": {
        "ref": "Quat"
      },
      "current_cursor_force": {
        "ref": "Vec3"
      },
      "current_cursor_position": {
        "ref": "Vec3"
      },
      "current_angular_torques": {
        "ref": "Vec3A"
      },
      "current_angular_position": {
        "ref": "Vec3A"
      },
      "control_domain": {
        "type": "string",
        "enum": [
          "cartesian",
          "angular"
        ]
      },
      "control_mode": {
        "type": "string",
        "enum": [
          "force",
          "position",
          "idle"
        ]
      },
      "transform": {
        "ref": "Transform"
      },
      "transform_velocity": {
        "ref": "Transform"
      },
      "navigation": {
        "ref": "NavigationStateOutput"
      }
    }
  },
  "VerseGripState": {
    "type": "object",
    "properties": {
      "button": {
        "type": "boolean"
      },
      "hall": {
        "type": "integer"
      },
      "orientation": {
        "ref": "Quat"
      },
      "transform": {
        "ref": "Transform"
      },
      "transform_velocity": {
        "ref": "Transform"
      }
    }
  },
  "WirelessVerseGripState": {
    "type": "object",
    "properties": {
      "battery_level": {
        "type": "number",
        "format": "float"
      },
      "battery_voltage": {
        "type": "number",
        "format": "float"
      },
      "buttons": {
        "type": "object",
        "properties": {
          "a": {
            "type": "boolean"
          },
          "b": {
            "type": "boolean"
          },
          "c": {
            "type": "boolean"
          }
        }
      },
      "hall": {
        "type": "integer"
      },
      "orientation": {
        "ref": "Quat"
      },
      "transform": {
        "ref": "Transform"
      },
      "transform_velocity": {
        "ref": "Transform"
      }
    }
  },
  "RukoTranslatedState": {
    "type": "object",
    "properties": {
      "battery_level": {
        "type": "number",
        "format": "float"
      },
      "battery_voltage": {
        "type": "number",
        "format": "float"
      },
      "buttons": {
        "type": "object",
        "properties": {
          "up": {
            "type": "boolean"
          },
          "down": {
            "type": "boolean"
          },
          "left": {
            "type": "boolean"
          },
          "right": {
            "type": "boolean"
          }
        }
      },
      "trigger": {
        "type": "integer"
      },
      "wheel": {
        "type": "integer"
      },
      "hall": {
        "type": "integer"
      },
      "orientation": {
        "ref": "Quat"
      },
      "transform": {
        "ref": "Transform"
      },
      "transform_velocity": {
        "ref": "Transform"
      }
    }
  },
  "KingfisherTranslatedState": {
    "type": "object",
    "properties": {
      "battery_level": {
        "type": "number",
        "format": "float"
      },
      "battery_voltage": {
        "type": "number",
        "format": "float"
      },
      "buttons": {
        "type": "object",
        "properties": {
          "a": {
            "type": "boolean"
          },
          "b": {
            "type": "boolean"
          },
          "c": {
            "type": "boolean"
          },
          "d": {
            "type": "boolean"
          },
          "e": {
            "type": "boolean"
          },
          "f": {
            "type": "boolean"
          }
        }
      },
      "trigger": {
        "type": "integer"
      },
      "hall": {
        "type": "integer"
      },
      "orientation": {
        "ref": "Quat"
      },
      "transform": {
        "ref": "Transform"
      },
      "transform_velocity": {
        "ref": "Transform"
      }
    }
  },
  "RawExtendedState": {
    "allOf": [
      {
        "ref": "WirelessVerseGripState"
      },
      {
        "type": "object",
        "properties": {
          "extension_data": {
            "type": "array",
            "items": {
              "type": "integer"
            },
            "minItems": 12,
            "maxItems": 12
          }
        }
      }
    ]
  },
  "CustomVerseGripInitialInventory": {
    "type": "object",
    "properties": {
      "device_id": {
        "type": "string"
      },
      "config": {
        "ref": "WirelessVerseGripConfig"
      },
      "state": {
        "ref": "RawExtendedState"
      },
      "status": {
        "ref": "WirelessVerseGripStatus"
      }
    }
  },
  "Inverse3Status": {
    "type": "object",
    "properties": {
      "calibrated": {
        "type": "boolean"
      },
      "in_use": {
        "type": "boolean"
      },
      "power_supply": {
        "type": "boolean"
      },
      "ready": {
        "type": "boolean"
      },
      "started": {
        "type": "boolean"
      },
      "navigation": {
        "ref": "NavigationStatus"
      }
    }
  },
  "VerseGripStatus": {
    "type": "object",
    "properties": {
      "error": {
        "type": "integer"
      },
      "ready": {
        "type": "boolean"
      }
    }
  },
  "WirelessVerseGripStatus": {
    "type": "object",
    "properties": {
      "connected": {
        "type": "boolean"
      },
      "awake": {
        "type": "boolean"
      },
      "ready": {
        "type": "boolean"
      }
    }
  }
};

// src/integrations/haply/validate.ts
function validate(value, schema, table, maxSteps, strict = false) {
  let steps = 0;
  const charge = () => {
    if (++steps > maxSteps) fail("capacity");
  };
  function known(s) {
    charge();
    if (s.ref) return known(table[s.ref] ?? fail("unsupported"));
    const keys = new Set(Object.keys(s.properties ?? {}));
    let open = !!s.additionalProperties;
    for (const part of s.allOf ?? []) {
      const r = known(part);
      for (const k of r.keys) keys.add(k);
      open ||= r.open;
    }
    return { keys, open };
  }
  function matches(v, s, ignoreExtras = false) {
    charge();
    if (s.ref) return matches(v, table[s.ref] ?? fail("unsupported"), ignoreExtras);
    if (s.enum && !s.enum.includes(v)) return false;
    if (s.oneOf || s.anyOf) {
      if (!(s.oneOf ?? s.anyOf).some((part) => matches(v, part, ignoreExtras))) return false;
    }
    if (s.allOf) {
      if (!s.allOf.every((part) => matches(v, part, true))) return false;
      if (strict && !ignoreExtras && v && typeof v === "object" && !Array.isArray(v)) {
        const r = known(s);
        if (!r.open && Object.keys(v).some((k) => !r.keys.has(k))) return false;
      }
    }
    if (s.type === "number" || s.type === "integer") {
      if (typeof v !== "number" || !Number.isFinite(v) || s.type === "integer" && !Number.isSafeInteger(v)) return false;
      if (s.format === "uint32" && (!Number.isInteger(v) || v < 0 || v > 4294967295)) return false;
      if (s.minimum !== void 0 && (v < s.minimum || s.exclusiveMinimum === true && v === s.minimum)) return false;
      if (s.maximum !== void 0 && (v > s.maximum || s.exclusiveMaximum === true && v === s.maximum)) return false;
      if (typeof s.exclusiveMinimum === "number" && v <= s.exclusiveMinimum || typeof s.exclusiveMaximum === "number" && v >= s.exclusiveMaximum) return false;
    } else if (s.type === "string") {
      if (typeof v !== "string") return false;
    } else if (s.type === "boolean") {
      if (typeof v !== "boolean") return false;
    } else if (s.type === "array") {
      if (!Array.isArray(v) || s.minItems !== void 0 && v.length < s.minItems || s.maxItems !== void 0 && v.length > s.maxItems) return false;
      if (s.items && !v.every((item) => matches(item, s.items))) return false;
    } else if (s.type === "object" || s.properties) {
      if (v === null || typeof v !== "object" || Array.isArray(v)) return false;
      const object2 = v;
      for (const key of s.required ?? []) if (!Object.hasOwn(object2, key)) return false;
      for (const [key, x] of Object.entries(object2)) {
        charge();
        const property = s.properties?.[key];
        if (property) {
          if (!matches(x, property)) return false;
        } else if (typeof s.additionalProperties === "object") {
          if (!matches(x, s.additionalProperties)) return false;
        } else if (s.additionalProperties === false || strict && !ignoreExtras && !s.additionalProperties) return false;
      }
    }
    return true;
  }
  if (!matches(value, schema)) fail("format");
}

// src/integrations/haply/ws.ts
var groups = ["inverse3", "verse_grip", "wireless_verse_grip", "custom_verse_grip"];
function entries(packet, inventory, command = false) {
  for (const family of groups) {
    const rows = packet[family];
    if (rows === void 0) continue;
    if (!Array.isArray(rows)) return fail("format");
    const ids = /* @__PURE__ */ new Set();
    for (const row of rows) {
      const r = object(row), id = identifier(r.device_id);
      if (ids.has(id)) fail("format");
      ids.add(id);
      if (!command) {
        object(r.state);
        object(r.status);
        if (inventory) object(r.config);
      }
    }
  }
}
function decodeHaplyFrame(input, options) {
  const { kind, ...rest } = fields(options, ["kind", "maxBytes", "maxValues", "maxDepth", "maxValidationSteps"]);
  if (kind !== "inventory" && kind !== "update") return fail("input");
  const o = limits(rest), raw = readMessage(input, o), packet = object(raw.packet);
  validate(packet, wsSchemas[kind === "inventory" ? "InitialInventoryPayload" : "StateUpdatePayload"], wsSchemas, o.maxValidationSteps);
  if (!Number.isSafeInteger(packet.session_id) || packet.session_id < 0 || packet.session_id > 4294967295) fail("format");
  entries(packet, kind === "inventory");
  return Object.freeze({ kind, packet, raw });
}
function decodeHaplyEvent(input, options = {}) {
  const o = limits(options), raw = readMessage(input, o), p = object(raw.packet);
  identifier(p.name);
  identifier(p.category);
  identifier(p.level);
  if (typeof p.message !== "string") fail("format");
  object(p.data);
  return Object.freeze({ packet: p, raw });
}
function haplyProbe(selection) {
  const s = fields(selection, ["family", "deviceId"]);
  if (!["inverse3", "verse_grip", "wireless_verse_grip"].includes(s.family)) fail("input");
  const id = identifier(s.deviceId);
  if (/[?*]/.test(id)) fail("input");
  const commands = Object.freeze({ [s.family === "inverse3" ? "probe_position" : "probe_orientation"]: Object.freeze({}) });
  return Object.freeze({ [s.family]: Object.freeze([Object.freeze({ device_id: id, commands })]) });
}
function encodeHaplyCommand(input, options = {}) {
  const o = limits(options), value = ownJson(input, o), packet = object(value);
  validate(packet, wsSchemas.ClientCommandPayload, wsSchemas, o.maxValidationSteps, true);
  entries(packet, false, true);
  return new TextEncoder().encode(stringify(value, o));
}

// src/integrations/haply/http-schema.ts
var httpSchemas = {
  "StandardResponse": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "error": {
        "type": "string"
      }
    },
    "required": [
      "ok"
    ]
  },
  "DeprecatedResponse": {
    "allOf": [
      {
        "ref": "StandardResponse"
      },
      {
        "type": "object",
        "properties": {
          "deprecation_warning": {
            "type": "string"
          },
          "route": {
            "type": "string"
          },
          "substitute": {
            "type": "string"
          }
        },
        "required": [
          "deprecation_warning"
        ]
      }
    ]
  },
  "VersionResponse": {
    "type": "object",
    "properties": {
      "project_name": {
        "type": "string"
      },
      "project_version": {
        "type": "string"
      },
      "git_branch": {
        "type": "string"
      },
      "git_tag": {
        "type": "string"
      },
      "git_hash": {
        "type": "string"
      },
      "git_describe": {
        "type": "string"
      },
      "build_time": {
        "type": "string"
      }
    },
    "required": [
      "project_name",
      "project_version",
      "git_branch",
      "git_tag",
      "git_hash",
      "git_describe",
      "build_time"
    ]
  },
  "ForceScaleRequest": {
    "type": "object",
    "properties": {
      "force_scale": {
        "type": "number",
        "format": "float"
      }
    },
    "required": [
      "force_scale"
    ]
  },
  "GravityCompensationRequest": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      },
      "scaling_factor": {
        "type": "number",
        "format": "float"
      }
    },
    "required": [
      "enabled",
      "scaling_factor"
    ]
  },
  "TorqueScalingRequest": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      }
    },
    "required": [
      "enabled"
    ]
  },
  "DeviceHandednessEnum": {
    "type": "string",
    "enum": [
      "left",
      "right"
    ]
  },
  "InverseSaveConfigRequest": {
    "type": "object",
    "properties": {}
  },
  "SerialEnableRequest": {
    "type": "object",
    "properties": {
      "enable": {
        "type": "boolean"
      }
    },
    "required": [
      "enable"
    ]
  },
  "VerseGripStopperEnableRequest": {
    "type": "object",
    "properties": {
      "enable": {
        "type": "boolean"
      },
      "hall": {
        "type": "boolean"
      }
    },
    "required": [
      "enable",
      "hall"
    ]
  },
  "ScreensaverEnableRequest": {
    "type": "object",
    "properties": {
      "enable": {
        "type": "boolean"
      }
    },
    "required": [
      "enable"
    ]
  },
  "Device": {
    "type": "object",
    "properties": {
      "id": {
        "type": "string"
      },
      "type": {
        "type": "string"
      },
      "family": {
        "type": "string"
      },
      "name": {
        "type": "string"
      },
      "status": {
        "type": "string"
      },
      "is_ready": {
        "type": "boolean"
      }
    }
  },
  "Session": {
    "type": "object",
    "properties": {
      "session_id": {
        "type": "integer",
        "format": "uint32"
      },
      "profile_name": {
        "type": "string"
      }
    }
  },
  "DevicesSnapshot": {
    "type": "object",
    "properties": {
      "devices": {
        "type": "array",
        "items": {
          "ref": "Device"
        }
      }
    }
  },
  "SessionsSnapshot": {
    "type": "object",
    "properties": {
      "sessions": {
        "type": "array",
        "items": {
          "ref": "Session"
        }
      }
    }
  },
  "StatusResponse": {
    "type": "object",
    "properties": {
      "detection": {
        "type": "object"
      },
      "devices": {
        "ref": "DevicesSnapshot"
      },
      "sessions": {
        "ref": "SessionsSnapshot"
      },
      "global": {
        "type": "object",
        "additionalProperties": {
          "type": "object"
        }
      }
    }
  },
  "Inverse3TorqueScaling": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      }
    },
    "required": [
      "enabled"
    ]
  },
  "Inverse3GravityCompensation": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      },
      "scaling_factor": {
        "type": "number",
        "format": "float"
      }
    },
    "required": [
      "enabled",
      "scaling_factor"
    ]
  },
  "Vec3": {
    "type": "object",
    "properties": {
      "x": {
        "type": "number",
        "format": "float"
      },
      "y": {
        "type": "number",
        "format": "float"
      },
      "z": {
        "type": "number",
        "format": "float"
      }
    }
  },
  "Quat": {
    "type": "object",
    "properties": {
      "x": {
        "type": "number",
        "format": "float"
      },
      "y": {
        "type": "number",
        "format": "float"
      },
      "z": {
        "type": "number",
        "format": "float"
      },
      "w": {
        "type": "number",
        "format": "float"
      }
    }
  },
  "Transform": {
    "type": "object",
    "properties": {
      "position": {
        "ref": "Vec3"
      },
      "rotation": {
        "ref": "Quat"
      },
      "scale": {
        "ref": "Vec3"
      }
    }
  },
  "CommandDataTransform": {
    "type": "object",
    "properties": {
      "transform": {
        "ref": "Transform"
      }
    },
    "required": [
      "transform"
    ]
  },
  "BasisConverter": {
    "type": "object",
    "properties": {
      "permutation": {
        "type": "string"
      }
    },
    "required": [
      "permutation"
    ]
  },
  "WorkspacePresetName": {
    "type": "object",
    "properties": {
      "preset": {
        "type": "string",
        "enum": [
          "device_defaults",
          "arm_front",
          "arm_front_centered",
          "led_front",
          "led_front_centered",
          "custom"
        ]
      }
    },
    "required": [
      "preset"
    ]
  },
  "PresetResponse": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "error": {
        "type": "string"
      },
      "data": {
        "ref": "WorkspacePresetName"
      }
    },
    "required": [
      "ok",
      "error",
      "data"
    ]
  },
  "SettingValue": {
    "type": "object",
    "additionalProperties": true
  },
  "SettingMetadata": {
    "type": "object",
    "properties": {
      "locked": {
        "type": "boolean"
      },
      "type_hint": {
        "type": "string"
      },
      "constraint": {
        "type": "object",
        "additionalProperties": true
      }
    },
    "required": [
      "locked",
      "type_hint"
    ]
  },
  "Setting": {
    "type": "object",
    "properties": {
      "value": {
        "ref": "SettingValue"
      },
      "metadata": {
        "ref": "SettingMetadata"
      }
    },
    "required": [
      "value",
      "metadata"
    ]
  },
  "SessionProfileRequest": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      },
      "required_version": {
        "type": "string"
      }
    },
    "required": [
      "name"
    ]
  },
  "SessionProfileResponse": {
    "type": "object",
    "properties": {
      "name": {
        "type": "string"
      }
    }
  },
  "DampingConfig": {
    "type": "object",
    "properties": {
      "scalar": {
        "type": "number",
        "format": "float"
      }
    },
    "required": [
      "scalar"
    ]
  },
  "DampingCommandData": {
    "type": "object",
    "properties": {
      "scalar": {
        "type": "number",
        "format": "float"
      },
      "execute": {
        "type": "boolean"
      }
    }
  },
  "DampingResponse": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "error": {
        "type": "string"
      },
      "data": {
        "ref": "DampingConfig"
      }
    },
    "required": [
      "ok",
      "error",
      "data"
    ]
  },
  "ForceGateConfig": {
    "type": "object",
    "properties": {
      "gain": {
        "type": "number",
        "format": "float"
      }
    },
    "required": [
      "gain"
    ]
  },
  "NavigationMode": {
    "type": "string",
    "enum": [
      "disabled",
      "bubble"
    ]
  },
  "BubbleCenterSettings": {
    "type": "object",
    "properties": {
      "position": {
        "ref": "Vec3"
      },
      "relative": {
        "type": "boolean"
      },
      "follow": {
        "type": "boolean"
      },
      "speed": {
        "type": "number",
        "format": "float",
        "minimum": 0
      }
    }
  },
  "CollisionDetectionSettings": {
    "type": "object",
    "properties": {
      "enabled": {
        "type": "boolean"
      },
      "force_threshold": {
        "type": "number",
        "format": "float"
      },
      "inflate_ratio": {
        "type": "number",
        "format": "float"
      },
      "exit_ratio": {
        "type": "number",
        "format": "float",
        "minimum": 0,
        "exclusiveMinimum": true,
        "maximum": 1
      }
    }
  },
  "SdfShape": {
    "type": "object",
    "properties": {
      "primitive": {
        "type": "string"
      },
      "parameters": {
        "type": "object",
        "additionalProperties": true
      }
    },
    "required": [
      "primitive"
    ]
  },
  "BubbleNavigationSettings": {
    "type": "object",
    "properties": {
      "center": {
        "ref": "BubbleCenterSettings"
      },
      "shape": {
        "ref": "SdfShape"
      },
      "velocity_zone_width": {
        "type": "number",
        "format": "float"
      },
      "max_velocity": {
        "type": "number",
        "format": "float"
      },
      "velocity_ease": {
        "type": "string"
      },
      "reset_velocity_on_entry": {
        "type": "boolean"
      },
      "bump_width": {
        "type": "number",
        "format": "float"
      },
      "bump_stiffness": {
        "type": "number",
        "format": "float"
      },
      "spring_inner": {
        "type": "number",
        "format": "float"
      },
      "spring_surface": {
        "type": "number",
        "format": "float"
      },
      "spring_outer": {
        "type": "number",
        "format": "float"
      },
      "wall_stiffness": {
        "type": "number",
        "format": "float"
      },
      "damping_inner": {
        "type": "number",
        "format": "float"
      },
      "damping_surface": {
        "type": "number",
        "format": "float"
      },
      "damping_outer": {
        "type": "number",
        "format": "float"
      },
      "rotation_enabled": {
        "type": "boolean"
      },
      "scale_enabled": {
        "type": "boolean"
      },
      "collision_detection": {
        "ref": "CollisionDetectionSettings"
      }
    }
  },
  "NavigationConfigureCommand": {
    "type": "object",
    "properties": {
      "execute": {
        "type": "boolean"
      },
      "mode": {
        "ref": "NavigationMode"
      },
      "bubble": {
        "ref": "BubbleNavigationSettings"
      }
    },
    "required": [
      "mode"
    ]
  },
  "NavigationConfigOutput": {
    "type": "object",
    "properties": {
      "bubble": {
        "ref": "BubbleNavigationSettings"
      }
    }
  },
  "AllSettings": {
    "type": "object",
    "additionalProperties": {
      "ref": "Setting"
    }
  },
  "AllSettingsResponse": {
    "type": "object",
    "properties": {
      "ok": {
        "type": "boolean"
      },
      "error": {
        "type": "string"
      },
      "data": {
        "ref": "AllSettings"
      }
    },
    "required": [
      "ok",
      "error",
      "data"
    ]
  }
};

// src/integrations/haply/http-operations.ts
var httpOperations = {
  "getVersionRoot": {
    "method": "GET",
    "path": "/",
    "input": {
      "type": "object",
      "properties": {},
      "required": []
    },
    "responses": {
      "200": {
        "ref": "VersionResponse"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "getVersion": {
    "method": "GET",
    "path": "/version",
    "input": {
      "type": "object",
      "properties": {},
      "required": []
    },
    "responses": {
      "200": {
        "ref": "VersionResponse"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "listSettings": {
    "method": "GET",
    "path": "/settings",
    "input": {
      "type": "object",
      "properties": {
        "query": {
          "type": "object",
          "properties": {
            "advanced": {
              "type": "boolean"
            },
            "deprecated": {
              "type": "boolean"
            }
          },
          "required": []
        }
      },
      "required": []
    },
    "responses": {
      "200": {
        "ref": "AllSettingsResponse"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "batchSettings": {
    "method": "POST",
    "path": "/settings",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "type": "object",
          "additionalProperties": true
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "listSettingsAlias": {
    "method": "GET",
    "path": "/settings/",
    "input": {
      "type": "object",
      "properties": {
        "query": {
          "type": "object",
          "properties": {
            "advanced": {
              "type": "boolean"
            },
            "deprecated": {
              "type": "boolean"
            }
          },
          "required": []
        }
      },
      "required": []
    },
    "responses": {
      "200": {
        "ref": "AllSettingsResponse"
      }
    },
    "mutates": false,
    "deprecated": true
  },
  "batchSettingsAlias": {
    "method": "POST",
    "path": "/settings/",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "type": "object",
          "additionalProperties": true
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "getSetting": {
    "method": "GET",
    "path": "/settings/{setting_key}",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "setting_key": {
              "type": "string"
            }
          },
          "required": [
            "setting_key"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "advanced": {
              "type": "boolean"
            },
            "deprecated": {
              "type": "boolean"
            }
          },
          "required": []
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "SettingValue"
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "updateSetting": {
    "method": "POST",
    "path": "/settings/{setting_key}",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "setting_key": {
              "type": "string"
            }
          },
          "required": [
            "setting_key"
          ]
        },
        "body": {
          "ref": "SettingValue"
        }
      },
      "required": [
        "path",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "501": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "deleteSetting": {
    "method": "DELETE",
    "path": "/settings/{setting_key}",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "setting_key": {
              "type": "string"
            }
          },
          "required": [
            "setting_key"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "501": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDevicesSnapshot31": {
    "method": "GET",
    "path": "/devices",
    "input": {
      "type": "object",
      "properties": {
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": []
        }
      },
      "required": []
    },
    "responses": {
      "200": {
        "ref": "DevicesSnapshot"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "devicesPortReset": {
    "method": "POST",
    "path": "/ports/{port}/reset",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "port": {
              "type": "string"
            }
          },
          "required": [
            "port"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getSessionsSnapshot31": {
    "method": "GET",
    "path": "/sessions",
    "input": {
      "type": "object",
      "properties": {},
      "required": []
    },
    "responses": {
      "200": {
        "ref": "SessionsSnapshot"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "getSessionById": {
    "method": "GET",
    "path": "/sessions/{session_id}",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "session_id": {
              "type": "string"
            }
          },
          "required": [
            "session_id"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "Session"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "getSessionProfile": {
    "method": "GET",
    "path": "/sessions/{session_id}/profile",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "session_id": {
              "type": "integer",
              "format": "uint32"
            }
          },
          "required": [
            "session_id"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "SessionProfileResponse"
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setSessionProfile": {
    "method": "POST",
    "path": "/sessions/{session_id}/profile",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "session_id": {
              "type": "integer",
              "format": "uint32"
            }
          },
          "required": [
            "session_id"
          ]
        },
        "body": {
          "ref": "SessionProfileRequest"
        }
      },
      "required": [
        "path",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "SessionProfileResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetSessionProfile": {
    "method": "DELETE",
    "path": "/sessions/{session_id}/profile",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "session_id": {
              "type": "integer",
              "format": "uint32"
            }
          },
          "required": [
            "session_id"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "SessionProfileResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "postForceScaleDeprecated": {
    "method": "POST",
    "path": "/force_scale",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "ForceScaleRequest"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeprecatedResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "postGravityCompensationDeprecated": {
    "method": "POST",
    "path": "/gravity_compensation",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "GravityCompensationRequest"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeprecatedResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "postTorqueScalingDeprecated": {
    "method": "POST",
    "path": "/torque_scaling",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "TorqueScalingRequest"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeprecatedResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "postDeviceHandednessDeprecated": {
    "method": "POST",
    "path": "/device_handedness",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "DeviceHandednessEnum"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeprecatedResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "saveConfiguration": {
    "method": "POST",
    "path": "/save_configuration",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "InverseSaveConfigRequest"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "StandardResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "postSerialEnableDeprecated": {
    "method": "POST",
    "path": "/serial_enable",
    "input": {
      "type": "object",
      "properties": {
        "body": {
          "ref": "SerialEnableRequest"
        }
      },
      "required": [
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeprecatedResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": true
  },
  "getExpertStatus31": {
    "method": "GET",
    "path": "/expert/status",
    "input": {
      "type": "object",
      "properties": {},
      "required": []
    },
    "responses": {
      "200": {
        "ref": "StatusResponse"
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "getDeviceHandedness": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/handedness",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeviceHandednessEnum"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceHandedness": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/handedness",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "body": {
          "ref": "DeviceHandednessEnum"
        }
      },
      "required": [
        "path",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DeviceHandednessEnum"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceTorqueScaling": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/torque_scaling",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "Inverse3TorqueScaling"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceTorqueScaling": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/torque_scaling",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "body": {
          "ref": "Inverse3TorqueScaling"
        }
      },
      "required": [
        "path",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "Inverse3TorqueScaling"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceGravityCompensation": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/gravity_compensation",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        }
      },
      "required": [
        "path"
      ]
    },
    "responses": {
      "200": {
        "ref": "Inverse3GravityCompensation"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceGravityCompensation": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/gravity_compensation",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "body": {
          "ref": "Inverse3GravityCompensation"
        }
      },
      "required": [
        "path",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "Inverse3GravityCompensation"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceBasis": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/basis",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "BasisConverter"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceBasis": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/basis",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "BasisConverter"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "BasisConverter"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceBasis": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/basis",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "BasisConverter"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceMount": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/mount",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceMount": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/mount",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "CommandDataTransform"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceMount": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/mount",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceWorkspacePreset": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/preset",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "PresetResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceWorkspacePreset": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/preset",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "WorkspacePresetName"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "PresetResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceWorkspacePreset": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/preset",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "PresetResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceTransformState": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/state/transform",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceTransformState": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/state/transform",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "CommandDataTransform"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceTransformState": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/state/transform",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "CommandDataTransform"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceDamping": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/filters/damping",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "DampingResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceDamping": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/filters/damping",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "DampingCommandData"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "DampingResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "422": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceDamping": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/filters/damping",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "DampingResponse"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "422": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceForceGate": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/filters/force_gate",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "ForceGateConfig"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceForceGate": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/filters/force_gate",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "ForceGateConfig"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "ForceGateConfig"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceForceGate": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/filters/force_gate",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "ForceGateConfig"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "getDeviceNavigation": {
    "method": "GET",
    "path": "/{device_type}/{id_or_index}/config/navigation",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "NavigationConfigOutput"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": false,
    "deprecated": false
  },
  "setDeviceNavigation": {
    "method": "POST",
    "path": "/{device_type}/{id_or_index}/config/navigation",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        },
        "body": {
          "ref": "NavigationConfigureCommand"
        }
      },
      "required": [
        "path",
        "query",
        "body"
      ]
    },
    "responses": {
      "200": {
        "ref": "NavigationConfigOutput"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  },
  "resetDeviceNavigation": {
    "method": "DELETE",
    "path": "/{device_type}/{id_or_index}/config/navigation",
    "input": {
      "type": "object",
      "properties": {
        "path": {
          "type": "object",
          "properties": {
            "device_type": {
              "type": "string"
            },
            "id_or_index": {
              "type": "string"
            }
          },
          "required": [
            "device_type",
            "id_or_index"
          ]
        },
        "query": {
          "type": "object",
          "properties": {
            "session": {
              "type": "string"
            }
          },
          "required": [
            "session"
          ]
        }
      },
      "required": [
        "path",
        "query"
      ]
    },
    "responses": {
      "200": {
        "ref": "NavigationConfigOutput"
      },
      "400": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      },
      "404": {
        "type": "object",
        "properties": {
          "ok": {
            "type": "boolean"
          },
          "error": {
            "type": "string"
          }
        },
        "required": [
          "ok",
          "error"
        ]
      }
    },
    "mutates": true,
    "deprecated": false
  }
};

// src/integrations/haply/http-operation-info.ts
var haplyHttpOperations = /* @__PURE__ */ Object.freeze({
  "getVersionRoot": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/", "mutates": false, "deprecated": false }),
  "getVersion": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/version", "mutates": false, "deprecated": false }),
  "listSettings": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/settings", "mutates": false, "deprecated": false }),
  "batchSettings": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/settings", "mutates": true, "deprecated": false }),
  "listSettingsAlias": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/settings/", "mutates": false, "deprecated": true }),
  "batchSettingsAlias": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/settings/", "mutates": true, "deprecated": true }),
  "getSetting": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/settings/{setting_key}", "mutates": false, "deprecated": false }),
  "updateSetting": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/settings/{setting_key}", "mutates": true, "deprecated": false }),
  "deleteSetting": /* @__PURE__ */ Object.freeze({ "method": "DELETE", "path": "/settings/{setting_key}", "mutates": true, "deprecated": false }),
  "getDevicesSnapshot31": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/devices", "mutates": false, "deprecated": false }),
  "devicesPortReset": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/ports/{port}/reset", "mutates": true, "deprecated": false }),
  "getSessionsSnapshot31": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/sessions", "mutates": false, "deprecated": false }),
  "getSessionById": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/sessions/{session_id}", "mutates": false, "deprecated": false }),
  "getSessionProfile": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/sessions/{session_id}/profile", "mutates": false, "deprecated": false }),
  "setSessionProfile": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/sessions/{session_id}/profile", "mutates": true, "deprecated": false }),
  "resetSessionProfile": /* @__PURE__ */ Object.freeze({ "method": "DELETE", "path": "/sessions/{session_id}/profile", "mutates": true, "deprecated": false }),
  "postForceScaleDeprecated": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/force_scale", "mutates": true, "deprecated": true }),
  "postGravityCompensationDeprecated": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/gravity_compensation", "mutates": true, "deprecated": true }),
  "postTorqueScalingDeprecated": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/torque_scaling", "mutates": true, "deprecated": true }),
  "postDeviceHandednessDeprecated": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/device_handedness", "mutates": true, "deprecated": true }),
  "saveConfiguration": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/save_configuration", "mutates": true, "deprecated": false }),
  "postSerialEnableDeprecated": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/serial_enable", "mutates": true, "deprecated": true }),
  "getExpertStatus31": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/expert/status", "mutates": false, "deprecated": false }),
  "getDeviceHandedness": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/{device_type}/{id_or_index}/config/handedness", "mutates": false, "deprecated": false }),
  "setDeviceHandedness": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/{device_type}/{id_or_index}/config/handedness", "mutates": true, "deprecated": false }),
  "getDeviceTorqueScaling": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/{device_type}/{id_or_index}/config/torque_scaling", "mutates": false, "deprecated": false }),
  "setDeviceTorqueScaling": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/{device_type}/{id_or_index}/config/torque_scaling", "mutates": true, "deprecated": false }),
  "getDeviceGravityCompensation": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/{device_type}/{id_or_index}/config/gravity_compensation", "mutates": false, "deprecated": false }),
  "setDeviceGravityCompensation": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/{device_type}/{id_or_index}/config/gravity_compensation", "mutates": true, "deprecated": false }),
  "getDeviceBasis": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/{device_type}/{id_or_index}/config/basis", "mutates": false, "deprecated": false }),
  "setDeviceBasis": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/{device_type}/{id_or_index}/config/basis", "mutates": true, "deprecated": false }),
  "resetDeviceBasis": /* @__PURE__ */ Object.freeze({ "method": "DELETE", "path": "/{device_type}/{id_or_index}/config/basis", "mutates": true, "deprecated": false }),
  "getDeviceMount": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/{device_type}/{id_or_index}/config/mount", "mutates": false, "deprecated": false }),
  "setDeviceMount": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/{device_type}/{id_or_index}/config/mount", "mutates": true, "deprecated": false }),
  "resetDeviceMount": /* @__PURE__ */ Object.freeze({ "method": "DELETE", "path": "/{device_type}/{id_or_index}/config/mount", "mutates": true, "deprecated": false }),
  "getDeviceWorkspacePreset": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/{device_type}/{id_or_index}/config/preset", "mutates": false, "deprecated": false }),
  "setDeviceWorkspacePreset": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/{device_type}/{id_or_index}/config/preset", "mutates": true, "deprecated": false }),
  "resetDeviceWorkspacePreset": /* @__PURE__ */ Object.freeze({ "method": "DELETE", "path": "/{device_type}/{id_or_index}/config/preset", "mutates": true, "deprecated": false }),
  "getDeviceTransformState": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/{device_type}/{id_or_index}/state/transform", "mutates": false, "deprecated": false }),
  "setDeviceTransformState": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/{device_type}/{id_or_index}/state/transform", "mutates": true, "deprecated": false }),
  "resetDeviceTransformState": /* @__PURE__ */ Object.freeze({ "method": "DELETE", "path": "/{device_type}/{id_or_index}/state/transform", "mutates": true, "deprecated": false }),
  "getDeviceDamping": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/{device_type}/{id_or_index}/config/filters/damping", "mutates": false, "deprecated": false }),
  "setDeviceDamping": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/{device_type}/{id_or_index}/config/filters/damping", "mutates": true, "deprecated": false }),
  "resetDeviceDamping": /* @__PURE__ */ Object.freeze({ "method": "DELETE", "path": "/{device_type}/{id_or_index}/config/filters/damping", "mutates": true, "deprecated": false }),
  "getDeviceForceGate": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/{device_type}/{id_or_index}/config/filters/force_gate", "mutates": false, "deprecated": false }),
  "setDeviceForceGate": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/{device_type}/{id_or_index}/config/filters/force_gate", "mutates": true, "deprecated": false }),
  "resetDeviceForceGate": /* @__PURE__ */ Object.freeze({ "method": "DELETE", "path": "/{device_type}/{id_or_index}/config/filters/force_gate", "mutates": true, "deprecated": false }),
  "getDeviceNavigation": /* @__PURE__ */ Object.freeze({ "method": "GET", "path": "/{device_type}/{id_or_index}/config/navigation", "mutates": false, "deprecated": false }),
  "setDeviceNavigation": /* @__PURE__ */ Object.freeze({ "method": "POST", "path": "/{device_type}/{id_or_index}/config/navigation", "mutates": true, "deprecated": false }),
  "resetDeviceNavigation": /* @__PURE__ */ Object.freeze({ "method": "DELETE", "path": "/{device_type}/{id_or_index}/config/navigation", "mutates": true, "deprecated": false })
});

// src/integrations/haply/http.ts
var operation = (id) => typeof id === "string" && Object.hasOwn(httpOperations, id) ? httpOperations[id] : fail("unsupported");
function prepareHaplyHttpRequest(id, input, options = {}) {
  const spec = operation(id), o = limits(options), value = ownJson(input, o);
  validate(value, spec.input, httpSchemas, o.maxValidationSteps, true);
  const request = object(value), path = spec.path.replace(/\{([^}]+)\}/g, (_, key) => {
    const value2 = object(request.path)[key];
    if (typeof value2 !== "string" && !(typeof value2 === "number" && Number.isSafeInteger(value2))) return fail("input");
    const part = String(value2);
    if (!part || /[\x00-\x1f\x7f]/.test(part)) return fail("input");
    const segments = key === "setting_key" ? part.split("/") : [part];
    if (segments.some((s) => s === "" || s === "." || s === "..")) return fail("input");
    return segments.map(encodeURIComponent).join("/");
  });
  const query = new URLSearchParams();
  if (request.query) for (const [k, v] of Object.entries(object(request.query))) query.set(k, String(v));
  const body = Object.hasOwn(request, "body") ? stringify(request.body, o) : void 0;
  const suffix = query.size ? "?" + query.toString() : "";
  if (new TextEncoder().encode(path + suffix).byteLength > o.maxBytes) fail("capacity");
  return Object.freeze({ operation: id, method: spec.method, path: path + suffix, ...body === void 0 ? {} : { body }, mutates: spec.mutates, deprecated: spec.deprecated });
}
function decodeHaplyHttpResponse(id, status, input, options = {}) {
  const spec = operation(id), o = limits(options);
  if (!Number.isInteger(status) || status < 100 || status > 599) fail("input");
  const raw = readMessage(input, o), packet = raw.packet;
  if (status >= 400) {
    const error = object(packet);
    if (error.ok !== false || typeof error.error !== "string") fail("format");
    return Object.freeze({ operation: id, status, kind: "http-error", packet, raw });
  }
  const schema = spec.responses[String(status)];
  if (!schema || status < 200 || status >= 300) fail("unsupported");
  validate(packet, schema, httpSchemas, o.maxValidationSteps);
  return Object.freeze({ operation: id, status, kind: "success", packet, raw });
}
export {
  HaplyError,
  decodeHaplyEvent,
  decodeHaplyFrame,
  decodeHaplyHttpResponse,
  encodeHaplyCommand,
  haplyHttpOperations,
  haplyProbe,
  prepareHaplyHttpRequest
};
