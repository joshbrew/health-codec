// src/local/devices/stream.ts
import { getDeviceProfile } from "./profiles.js";

// src/local/devices/framing.ts
function createBinaryFramer(spec) {
  if (!Number.isInteger(spec.maxFrameBytes) || spec.maxFrameBytes < 1 || spec.maxFrameBytes > 65536 || !spec.header.length || spec.header.length > 8) throw new RangeError("Invalid framing limits");
  const buffer = new Uint8Array(spec.maxFrameBytes);
  let used = 0, discarded = 0;
  return {
    get bufferedBytes() {
      return used;
    },
    get discardedBytes() {
      return discarded;
    },
    reset() {
      used = discarded = 0;
    },
    push(chunk, emit, onDiscard) {
      if (chunk.byteLength > 65536) throw new RangeError("Input chunk exceeds 64 KiB");
      const skipped = onDiscard ? new Uint8Array(Math.min(4096, chunk.length + used)) : void 0;
      let skippedCount = 0;
      const flush = () => {
        if (skipped && skippedCount) {
          onDiscard(skipped.slice(0, skippedCount));
          skippedCount = 0;
        }
      };
      const advance = () => {
        if (skipped) {
          skipped[skippedCount++] = buffer[0];
          if (skippedCount === skipped.length) flush();
        }
        buffer.copyWithin(0, 1, used);
        used--;
        discarded++;
      };
      for (const byte of chunk) {
        if (used === buffer.length) throw new RangeError("Framing buffer full");
        buffer[used++] = byte;
        while (used) {
          let match = true;
          for (let i = 0; i < Math.min(used, spec.header.length); i++) if (buffer[i] !== spec.header[i]) {
            match = false;
            break;
          }
          if (!match) {
            advance();
            continue;
          }
          if (used < spec.header.length) break;
          const length = spec.frameLength(buffer.subarray(0, used));
          if (length === void 0) {
            if (used === buffer.length) throw new RangeError("Cannot determine packet length within framing limit");
            break;
          }
          if (!Number.isInteger(length) || length < spec.header.length || length > buffer.length) {
            advance();
            continue;
          }
          if (used < length) break;
          const frame = buffer.subarray(0, length);
          if (spec.valid && !spec.valid(frame)) {
            advance();
            continue;
          }
          const output = (spec.payload ? spec.payload(frame) : frame).slice();
          used = 0;
          flush();
          emit(output);
          break;
        }
      }
      flush();
    },
    finish() {
      if (used) throw new RangeError(`Truncated binary frame: ${used} bytes remain`);
    }
  };
}
function createLineFramer(maxBytes = 4096) {
  if (!Number.isInteger(maxBytes) || maxBytes < 1 || maxBytes > 65536) throw new RangeError("Invalid line limit");
  const buffer = new Uint8Array(maxBytes);
  let used = 0;
  return {
    get bufferedBytes() {
      return used;
    },
    reset() {
      used = 0;
    },
    push(chunk, emit) {
      if (chunk.byteLength > 65536) throw new RangeError("Input chunk exceeds 64 KiB");
      for (const byte of chunk) {
        if (byte === 10) {
          const length = used && buffer[used - 1] === 13 ? used - 1 : used;
          const line = buffer.slice(0, length);
          used = 0;
          emit(line);
        } else {
          if (used === maxBytes) {
            used = 0;
            throw new RangeError("Device line exceeds limit");
          }
          buffer[used++] = byte;
        }
      }
    },
    finish(emit) {
      if (used) {
        const line = buffer.slice(0, used);
        used = 0;
        emit(line);
      }
    }
  };
}
var cytonFraming = { header: [160], maxFrameBytes: 33, frameLength: () => 33, valid: (p) => (p[32] & 240) === 192 };
function freeEegFraming(channels) {
  const length = 1 + channels * 3 + 12;
  return { header: [192, 160], maxFrameBytes: length + 2, frameLength: () => length + 2, payload: (p) => p.subarray(2) };
}
function nrfFraming(environment = "bmp280") {
  const sizes = { 2: 225, 3: 225, 4: 243, 5: 195, 6: environment === "bme280" ? 74 : 50 };
  return { header: [240, 240], maxFrameBytes: 260, frameLength: (p) => p.length < 4 ? void 0 : sizes[p[2]] ? sizes[p[2]] + 4 : -1, payload: (p) => p.subarray(2) };
}

// src/integrations/peanut/fields.ts
var peanutFields = Object.freeze({
  2: { key: "poorSignal", bytes: 1 },
  144: { key: "hegRaw", bytes: 4 },
  145: { key: "filteredHegRaw", bytes: 4 },
  147: { key: "rawData4", bytes: 16 },
  148: { key: "rawData6", bytes: 24 },
  160: { key: "sampleNumber", bytes: 4 },
  176: { key: "debug0", bytes: 4 },
  177: { key: "debug1", bytes: 4 },
  178: { key: "debug2", bytes: 4 },
  179: { key: "debug3", bytes: 4 },
  180: { key: "debug4", bytes: 24 },
  181: { key: "debug5", bytes: 24 },
  182: { key: "rawData27", bytes: 105 }
});

// src/local/devices/types.ts
function bytes(input) {
  return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}
function packet(input, stream, samples, metadata = {}) {
  return { kind: samples ? "samples" : "status", stream, samples, units: samples ? Object.fromEntries(Object.keys(samples).map((k) => [k, "count"])) : void 0, metadata, raw: bytes(input).slice() };
}

// src/local/devices/profile-stream.ts
function createProfileStream(options) {
  const { profile } = options;
  const decoder = profile.createDecoder(options.stream, options.settings);
  const serial = options.stream === "serial";
  if (serial && !profile.serial) throw new TypeError("Profile has no serial wire contract");
  let delivery = serial ? profile.serial.framing : profile.ble?.streams[options.stream]?.delivery ?? "packet";
  if (!serial && delivery === "line" && options.settings?.textFraming !== "line") delivery = "packet";
  let framing = options.framing;
  if (!framing && delivery === "cyton") framing = cytonFraming;
  if (!framing && /^freeeeg(16|32|128)$/.test(delivery)) framing = freeEegFraming(Number(delivery.slice(7)));
  if (!framing && delivery === "nrf5x") framing = nrfFraming(options.environment);
  const binary = framing ? createBinaryFramer(framing) : void 0, line = delivery === "line" ? createLineFramer() : void 0;
  const peanutBuffer = new Uint8Array(106);
  let peanutUsed = 0, synced = false, marker = false;
  const reset = () => {
    decoder.reset();
    binary?.reset();
    line?.reset();
    peanutUsed = 0;
    synced = marker = false;
  };
  return {
    reset,
    get bufferedBytes() {
      return binary?.bufferedBytes ?? line?.bufferedBytes ?? peanutUsed;
    },
    get discardedBytes() {
      return binary?.discardedBytes ?? 0;
    },
    push(input, emit) {
      const chunk = bytes(input);
      if (chunk.length > 65536) throw new RangeError("Device input exceeds 64 KiB");
      let count = 0;
      const decode = (frame) => {
        for (const result of decoder.decode(frame)) {
          if (++count > 4096) throw new RangeError("Too many packets in one device chunk");
          emit(result);
        }
      };
      try {
        if (binary) binary.push(chunk, decode, (skipped) => {
          if (++count > 4096) throw new RangeError("Too many packets in device chunk");
          emit({ ...packet(skipped, `${profile.id}-wire-log`), kind: "log", text: new TextDecoder().decode(skipped), metadata: { reason: "bytes-outside-valid-binary-frame", discardedBytes: binary.discardedBytes } });
        });
        else if (line) line.push(chunk, decode);
        else if (delivery === "peanut-code3") {
          const skipped = [];
          const flushLog = () => {
            if (skipped.length) {
              if (++count > 4096) throw new RangeError("Too many packets in device chunk");
              emit({ ...packet(Uint8Array.from(skipped), "peanut-wire-log"), kind: "log", metadata: { reason: "bytes-outside-known-protocol3-field" } });
              skipped.length = 0;
            }
          };
          const skip = (value) => {
            skipped.push(value);
            if (skipped.length === 4096) flushLog();
          };
          for (const value of chunk) {
            if (!synced) {
              if (marker && value === 170) {
                synced = true;
                marker = false;
                flushLog();
              } else {
                if (marker) skip(170);
                marker = value === 170;
                if (!marker) skip(value);
              }
              continue;
            }
            if (!peanutUsed && value === 170) {
              synced = false;
              marker = true;
              continue;
            }
            peanutBuffer[peanutUsed++] = value;
            const field = peanutFields[peanutBuffer[0]];
            if (!field) {
              decode(peanutBuffer.subarray(0, peanutUsed));
              synced = false;
              marker = false;
              peanutUsed = 0;
              continue;
            }
            if (peanutUsed === field.bytes + 1) {
              decode(peanutBuffer.subarray(0, peanutUsed));
              peanutUsed = 0;
            }
          }
          flushLog();
        } else decode(chunk);
      } catch (error) {
        reset();
        throw error;
      }
    },
    finish(emit) {
      binary?.finish();
      line?.finish((frame) => decoder.decode(frame).forEach(emit));
      if (peanutUsed || marker) throw new RangeError("Truncated Peanut field or synchronization marker");
    }
  };
}

// src/local/devices/stream.ts
function createDeviceStream(options) {
  const profile = typeof options.profile === "string" ? getDeviceProfile(options.profile) : options.profile;
  return createProfileStream({ ...options, profile });
}
export {
  createDeviceStream
};
