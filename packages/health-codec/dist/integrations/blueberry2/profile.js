// src/local/devices/types.ts
function bytes(input) {
  return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
}
function view(input) {
  return new DataView(input.buffer, input.byteOffset, input.byteLength);
}
function exact(input, size) {
  if (input.byteLength !== size) throw new RangeError(`Expected ${size} bytes, received ${input.byteLength}`);
  return view(input);
}
function packet(input, stream, samples, metadata = {}) {
  return { kind: samples ? "samples" : "status", stream, samples, units: samples ? Object.fromEntries(Object.keys(samples).map((k) => [k, "count"])) : void 0, metadata, raw: bytes(input).slice() };
}
function stateless(decode) {
  return { decode, reset() {
  } };
}

// src/integrations/blueberry/decoder.ts
function decodeBlueberry(input, stream = "blueberry") {
  const v = exact(input, 14), red = v.getInt32(2), ir = v.getInt32(6), ir2 = v.getInt32(10), denominator = (ir + ir2) / 2;
  const result = packet(input, stream, { red: Float64Array.of(red), infrared: Float64Array.of(ir), infrared2: Float64Array.of(ir2) }, { prefix: bytes(input).slice(0, 2), ratio: denominator === 0 ? null : red / denominator, ratioValid: denominator !== 0 });
  return [{ ...result, nominalSampleRateHz: 40 }];
}

// src/integrations/blueberry/profile-factory.ts
var blueberryService = "0f0e0d0c-0b0a-0908-0706-050403020100";
function blueberry(two) {
  const id = two ? "blueberry2" : "blueberry";
  return { id, ble: { namePrefix: "blueberry", streams: two ? { long: { service: blueberryService, characteristic: "4f4e4d4c-4b6a-6968-6766-656463426160", delivery: "packet" }, short: { service: blueberryService, characteristic: "4f4e4d4c-4b5a-5958-5756-555453425150", delivery: "packet" } } : { data: { service: blueberryService, characteristic: "3f3e3d3c-3b3a-3938-3736-353433323130", delivery: "packet" } }, write: { service: blueberryService, characteristic: "1f1e1d1c-1b1a-1918-1716-151413121110" } }, createDecoder(stream) {
    if (!(two ? ["long", "short"] : ["data"]).includes(stream)) throw new TypeError("Unknown Blueberry stream");
    return stateless((p) => decodeBlueberry(p, two ? `${id}-${stream}` : id));
  } };
}

// src/integrations/blueberry2/profile.ts
var profile = blueberry(true);
export {
  profile
};
