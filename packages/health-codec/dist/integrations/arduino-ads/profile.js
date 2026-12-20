// src/local/devices/types.ts
function bytes(input) {
  return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}
function packet(input, stream, samples, metadata = {}) {
  return { kind: samples ? "samples" : "status", stream, samples, units: samples ? Object.fromEntries(Object.keys(samples).map((k) => [k, "count"])) : void 0, metadata, raw: bytes(input).slice() };
}
function stateless(decode) {
  return { decode, reset() {
  } };
}

// src/local/devices/text.ts
var eegKeys = (n) => Array.from({ length: n }, (_, i) => `eeg${i + 1}`);
var numeric = (value) => value.trim() !== "" && Number.isFinite(Number(value));
function decodeText(input, kind) {
  const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes(input)).replace(/\r?\n$/, ""), parts = text.split(kind === "arduino-ads" ? /[|,\t]/ : "|");
  const log = () => [{ ...packet(input, kind), kind: "log", text }];
  if (kind === "espruino") return log();
  const count = parts.length, valid = parts.every(numeric);
  if (!valid || (kind === "hegduino" ? ![3, 4, 5, 6].includes(count) : kind === "statechanger" ? count !== 10 : count !== 8)) return log();
  const values = parts.map(Number), short = kind === "hegduino" && count === 3;
  const keys = kind === "arduino-ads" ? eegKeys(8) : kind === "statechanger" ? ["left.red", "left.infrared", "left.heg", "center.red", "center.infrared", "center.heg", "right.red", "right.infrared", "right.heg"] : ["red", "infrared", "heg", "ambient", "temperature"].slice(0, short ? 3 : count - 1);
  const timed = kind !== "arduino-ads" && !short;
  const result = packet(input, kind, Object.fromEntries(keys.map((k, i) => [k, Float64Array.of(values[i + (timed ? 1 : 0)])])), { format: short ? "short-3-fields" : "full" });
  if (timed) result.deviceTime = { value: values[0], unit: "firmware-native" };
  return [result];
}

// src/integrations/arduino-ads/profile.ts
var profile = { id: "arduino-ads", serial: { baudRate: 115200, framing: "line" }, createDecoder: () => stateless((p) => decodeText(p, "arduino-ads")) };
export {
  profile
};
