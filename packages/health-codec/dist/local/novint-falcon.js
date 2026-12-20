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
function snapshotNativeRecord(input, limits, fail2) {
  const { maxBytes, maxValues, maxDepth, maxArray } = limits;
  let bytes2 = 0, values = 0;
  const active = /* @__PURE__ */ new Set();
  const charge = (n) => {
    bytes2 += n;
    if (bytes2 > maxBytes) fail2("capacity");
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
  return { value: copy(input, 0), bytes: bytes2, values };
}

// src/integrations/novint-falcon/codec.ts
var NOVINT_FALCON_PROFILE = "libnifalcon-f7c727aa-novint-sdk";
var NovintFalconError = class extends Error {
  constructor(code) {
    super(`Novint Falcon ${code}`);
    this.code = code;
    this.name = "NovintFalconError";
  }
  code;
};
function fail(code) {
  throw new NovintFalconError(code);
}
var typed2 = Object.getPrototypeOf(Uint8Array.prototype);
var lengthOf2 = Object.getOwnPropertyDescriptor(typed2, "length").get;
var bufferOf2 = Object.getOwnPropertyDescriptor(typed2, "buffer").get;
function bytes(input, max) {
  try {
    if (!(input instanceof Uint8Array)) return fail("format");
    const length = lengthOf2.call(input), buffer = bufferOf2.call(input);
    if (!(buffer instanceof ArrayBuffer)) return fail("format");
    if (length > max) return fail("capacity");
    const copy = new Uint8Array(length);
    Uint8Array.prototype.set.call(copy, input);
    return copy;
  } catch (error) {
    if (error instanceof NovintFalconError) throw error;
    return fail("format");
  }
}
function valid(raw) {
  if (raw.length !== 16 || raw[0] !== 60 || raw[15] !== 62) return false;
  for (let i = 1; i <= 12; i++) if (raw[i] < 65 || raw[i] > 80) return false;
  return raw[13] >= 65 && raw[13] <= 192;
}
function decodeOwned(raw) {
  if (!valid(raw)) return fail("format");
  const values = [];
  for (let axis = 0; axis < 3; axis++) {
    const at = 1 + axis * 4;
    const unsigned = raw[at] - 65 | raw[at + 1] - 65 << 4 | raw[at + 2] - 65 << 8 | raw[at + 3] - 65 << 12;
    values.push(unsigned >= 32768 ? unsigned - 65536 : unsigned);
  }
  const status = raw[13] - 65, gripMask = status & 15, homingMask = status >> 4 & 7;
  return Object.freeze({ profile: NOVINT_FALCON_PROFILE, encoders: Object.freeze(values), gripMask, homingMask, allEncodersReportedHomed: homingMask === 7, buttons: Object.freeze({ plus: !!(gripMask & 1), forward: !!(gripMask & 2), center: !!(gripMask & 4), minus: !!(gripMask & 8) }), status: Object.freeze({ encodedByte: raw[13], value: status }), unknownByte14: raw[14], raw });
}
function decodeNovintFalconFrame(input) {
  return decodeOwned(bytes(input, 16));
}
function encodeNovintFalconCommand(input) {
  const { value } = snapshotNativeRecord(input, { maxBytes: 1024, maxValues: 24, maxDepth: 3, maxArray: 3 }, fail);
  if (!value || typeof value !== "object" || Array.isArray(value)) return fail("format");
  const v = value;
  if (Object.keys(v).some((k) => !["motorCommands", "ledMask", "homingMode"].includes(k)) || !Array.isArray(v.motorCommands) || v.motorCommands.length !== 3) return fail("format");
  const led = v.ledMask === void 0 ? 0 : v.ledMask, homing = v.homingMode === void 0 ? false : v.homingMode;
  if (typeof led !== "number" || !Number.isInteger(led) || led < 0 || led > 14 || (led & 1) !== 0 || typeof homing !== "boolean") return fail("format");
  const out = new Uint8Array(16).fill(65);
  out[0] = 60;
  out[15] = 62;
  for (let i = 0; i < 3; i++) {
    const n = v.motorCommands[i];
    if (typeof n !== "number" || !Number.isInteger(n) || n < -32768 || n > 32767) return fail("format");
    const bits = n & 65535;
    for (let j = 0; j < 4; j++) out[1 + i * 4 + j] = 65 + (bits >>> j * 4 & 15);
  }
  out[13] = 65 + (led | (homing ? 1 : 0));
  return out;
}
function decodeNovintFalconUsbPacket(input) {
  const raw = bytes(input, 64);
  if (raw.length < 2) return fail("format");
  return Object.freeze({ modemStatus: Object.freeze([raw[0], raw[1]]), payload: raw.slice(2), raw });
}
var NovintFalconFrameDecoder = class {
  #tail = new Uint8Array(16);
  #at = 0;
  #received = 0;
  #discarded = 0;
  #frames = 0;
  #malformed = 0;
  #failed = false;
  #closed = false;
  #maxChunk;
  #maxFrames;
  constructor(options = {}) {
    const { value } = snapshotNativeRecord(options, { maxBytes: 1024, maxValues: 8, maxDepth: 2, maxArray: 0 }, fail);
    if (!value || typeof value !== "object" || Array.isArray(value)) fail("format");
    const o = value;
    if (Object.keys(o).some((k) => !["maxChunkBytes", "maxFramesPerPush"].includes(k))) fail("format");
    const chunk = o.maxChunkBytes === void 0 ? 65536 : o.maxChunkBytes, frames = o.maxFramesPerPush === void 0 ? 256 : o.maxFramesPerPush;
    if (typeof chunk !== "number" || !Number.isInteger(chunk) || chunk < 1 || chunk > 65536 || typeof frames !== "number" || !Number.isInteger(frames) || frames < 1 || frames > 4096) fail("capacity");
    this.#maxChunk = chunk;
    this.#maxFrames = frames;
  }
  push(input) {
    if (this.#closed || this.#failed) return fail("closed");
    const data = bytes(input, this.#maxChunk), out = [];
    if (!Number.isSafeInteger(this.#received + data.length)) {
      this.#failed = true;
      return fail("capacity");
    }
    this.#received += data.length;
    for (const b of data) {
      if (!this.#at && b !== 60) {
        this.#discarded++;
        continue;
      }
      this.#tail[this.#at++] = b;
      if (this.#at < 16) continue;
      if (valid(this.#tail)) {
        if (out.length >= this.#maxFrames || this.#frames === Number.MAX_SAFE_INTEGER) {
          this.#failed = true;
          this.#at = 0;
          return fail("capacity");
        }
        out.push(decodeOwned(this.#tail.slice()));
        this.#frames++;
        this.#at = 0;
      } else {
        this.#malformed++;
        let next = 1;
        while (next < 16 && this.#tail[next] !== 60) next++;
        this.#discarded += next;
        this.#tail.copyWithin(0, next);
        this.#at = 16 - next;
      }
    }
    return Object.freeze(out);
  }
  /** End of source. Returns an owned incomplete tail;never pads/invents a frame. */
  finish() {
    if (this.#closed || this.#failed) return fail("closed");
    this.#closed = true;
    const tail = this.#tail.slice(0, this.#at);
    this.#at = 0;
    return Object.freeze({ tail, stats: this.stats() });
  }
  stats() {
    return Object.freeze({ receivedBytes: this.#received, discardedBytes: this.#discarded, frames: this.#frames, malformedFrames: this.#malformed, retainedBytes: this.#at, failed: this.#failed, closed: this.#closed });
  }
  reset() {
    this.#at = this.#received = this.#discarded = this.#frames = this.#malformed = 0;
    this.#failed = this.#closed = false;
    this.#tail.fill(0);
  }
};

// src/integrations/novint-falcon/contract.ts
var freeze = (value) => {
  if (value && typeof value === "object") {
    for (const v of Object.values(value)) freeze(v);
    Object.freeze(value);
  }
  return value;
};
var novintFalconContract = /* @__PURE__ */ freeze({
  "profile": "libnifalcon-f7c727aa-novint-sdk",
  "commit": "f7c727aa24403ea10dc1507d7d396eeb7d55564a",
  "declaredVersion": [
    1,
    0,
    2
  ],
  "wire": {
    "packetBytes": 16,
    "start": 60,
    "end": 62,
    "nibbleOffset": 65,
    "nibbleOrder": "least-significant-first",
    "encoderCount": 3,
    "encoderBits": 16,
    "signed": true,
    "statusIndex": 13,
    "gripMask": 15,
    "homingMask": 7,
    "unknownIndex": 14,
    "commandHomingBit": 1,
    "commandLedMask": 14,
    "commandReservedByte14": 65
  },
  "usb": {
    "vendorId": 1027,
    "productId": 52040,
    "interface": 0,
    "inputEndpoint": 129,
    "outputEndpoint": 2,
    "selectedReadPacketBytes": 64,
    "statusBytes": 2,
    "ftd2xxNormalBaud": 1456312,
    "libusbNormalDivisor": 2
  },
  "enums": {
    "FalconDevice": {
      "FALCON_DEVICE_NO_COMM_SET": 1e3,
      "FALCON_DEVICE_NO_FIRMWARE_SET": 1001,
      "FALCON_DEVICE_NO_KINEMATIC_SET": 1002,
      "FALCON_DEVICE_NO_GRIP_SET": 1003,
      "FALCON_DEVICE_NO_FIRMWARE_LOADED": 1004,
      "FALCON_DEVICE_FIRMWARE_NOT_VALID": 1005,
      "FALCON_DEVICE_FIRMWARE_CHECKSUM_MISMATCH": 1006,
      "FALCON_LOOP_FIRMWARE": 1,
      "FALCON_LOOP_KINEMATIC": 2,
      "FALCON_LOOP_GRIP": 4
    },
    "FalconComm": {
      "FALCON_COMM_DEVICE_ERROR": 2e3,
      "FALCON_COMM_NOT_INITIALIZED": 2001,
      "FALCON_COMM_DEVICE_NOT_FOUND_ERROR": 2002,
      "FALCON_COMM_DEVICE_NOT_VALID_ERROR": 2003,
      "FALCON_COMM_DEVICE_INDEX_OUT_OF_RANGE_ERROR": 2004,
      "FALCON_COMM_FIRMWARE_NOT_FOUND_ERROR": 2005,
      "FALCON_COMM_WRITE_ERROR": 2006,
      "FALCON_COMM_READ_ERROR": 2007
    },
    "FalconFirmware": {
      "GREEN_LED": 2,
      "BLUE_LED": 4,
      "RED_LED": 8,
      "ENCODER_1_HOMED": 1,
      "ENCODER_2_HOMED": 2,
      "ENCODER_3_HOMED": 4,
      "FALCON_FIRMWARE_NO_COMM_SET": 3e3,
      "FALCON_FIRMWARE_NO_FIRMWARE_SET": 3001,
      "FALCON_FIRMWARE_NO_FIRMWARE_LOADED": 3002,
      "FALCON_FIRMWARE_FILE_NOT_VALID": 3003,
      "FALCON_FIRMWARE_CHECKSUM_MISMATCH": 3004
    },
    "FalconGripFourButton": {
      "BUTTON_1": 1,
      "BUTTON_2": 2,
      "BUTTON_3": 4,
      "BUTTON_4": 8,
      "PLUS_BUTTON": 1,
      "FORWARD_BUTTON": 2,
      "CENTER_BUTTON": 4,
      "MINUS_BUTTON": 8
    }
  },
  "effects": {
    "FalconFirmware.constructor": {
      "returns": "constructor",
      "effect": "Initializes forces/encoders to zero and homing mode false,but does not explicitly initialize LED or reported-homing members. Set outgoing state explicitly and do not publish pre-reply observations.",
      "source": "src/core/FalconFirmware.cpp"
    },
    "FalconDevice.open": {
      "returns": "bool",
      "effect": "Opens/resets selected native USB/FTDI device and firmware request state;index is not a stable identity.",
      "source": "src/core/FalconDevice.cpp"
    },
    "FalconDevice.close": {
      "returns": "void",
      "effect": "Delegates comm close and resets request state;does not acknowledge motor zero or check delegated bool.",
      "source": "src/core/FalconDevice.cpp"
    },
    "FalconCommFTD2XX.close": {
      "returns": "bool",
      "effect": "Clears its open flag and calls FT_Close without inspecting the returned driver status;bool alone is not a checked native release acknowledgement.",
      "source": "src/comm/FalconCommFTD2XX.cpp"
    },
    "FalconDevice.runIOLoop": {
      "returns": "bool",
      "effect": "May compute/set force commands before I/O. Firmware runIOLoop is evaluated even when FALCON_LOOP_FIRMWARE flag is absent.",
      "source": "src/core/FalconDevice.cpp"
    },
    "FalconFirmware.isFirmwareLoaded": {
      "returns": "bool",
      "effect": "Active probe:up to10 groups of100 I/O attempts,not a read-only cached property.",
      "source": "src/core/FalconFirmware.cpp"
    },
    "FalconFirmware.resetFirmwareState": {
      "returns": "void",
      "effect": "Only clears m_hasWritten;does not zero forces,LEDs,homing or all cached measurements.",
      "source": "include/falcon/core/FalconFirmware.h"
    },
    "FalconFirmware.loadFirmware": {
      "returns": "bool",
      "effect": "Changes firmware/normal communication modes and writes firmware blocks;external firmware and deployment terms required.",
      "source": "src/core/FalconFirmware.cpp"
    },
    "FalconFirmwareNovintSDK.runIOLoop": {
      "returns": "bool",
      "effect": "Polls,reads pending responses and writes a next16-byte motor/LED/homing command;false may mean no fresh reply yet.",
      "source": "src/firmware/FalconFirmwareNovintSDK.cpp"
    },
    "FalconFirmwareNovintSDK.getRawReturn": {
      "returns": "std::string",
      "effect": "C-string conversion truncates at embedded NUL,including unknown byte14;not always the full raw16 bytes.",
      "source": "src/firmware/FalconFirmwareNovintSDK.cpp"
    },
    "FalconDevice.getPosition": {
      "returns": "std::array<double,3>",
      "effect": "Cached kinematic state,initially zero;not an acquisition/freshness acknowledgement.",
      "source": "include/falcon/core/FalconDevice.h"
    },
    "FalconKinematicStamper.getPosition": {
      "returns": "bool",
      "effect": "Software-derived Cartesian meters;requires explicit geometry/origin/homing validity,not a direct wire field.",
      "source": "include/falcon/kinematic/FalconKinematicStamper.h"
    },
    "FalconDeviceThread.startThread": {
      "returns": "void",
      "effect": "Example runs an unpaced native loop;shared bool/position accesses have no observed mutex/atomic synchronization.",
      "source": "src/util/FalconDeviceThread.cpp"
    }
  }
});
export {
  NOVINT_FALCON_PROFILE,
  NovintFalconError,
  NovintFalconFrameDecoder,
  decodeNovintFalconFrame,
  decodeNovintFalconUsbPacket,
  encodeNovintFalconCommand,
  novintFalconContract
};
