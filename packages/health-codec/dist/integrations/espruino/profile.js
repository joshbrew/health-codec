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

// src/local/devices/profile-helpers.ts
var nus = "6e400001-b5a3-f393-e0a9-e50e24dcca9e";
var nusWrite = "6e400002-b5a3-f393-e0a9-e50e24dcca9e";
var nusRead = "6e400003-b5a3-f393-e0a9-e50e24dcca9e";
var nusBle = (delivery, namePrefix) => ({ namePrefix, streams: { data: { service: nus, characteristic: nusRead, delivery } }, write: { service: nus, characteristic: nusWrite, chunkBytes: 20 } });

// src/integrations/espruino/profile.ts
var profile = { id: "espruino", ble: nusBle("packet"), createDecoder: () => stateless((p) => [{ ...packet(p, "espruino-bytes"), kind: "unknown" }]) };
export {
  profile
};
