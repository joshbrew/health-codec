/** Portable original synthetic callback snapshot;no native runtime. */
export async function proveIntersonRf(load) {
  const { decodeIntersonRf } = await load();
  const bytes = new Uint8Array(127 * 2048 * 2),
    d = new DataView(bytes.buffer);
  d.setInt16(0, -32768, true);
  d.setInt16(512, 256, true);
  d.setInt16(bytes.length - 2, 32767, true);
  const r = decodeIntersonRf(bytes, { format: "simpli-array-sdk2-rf" });
  bytes.fill(0);
  if (
    r.samples[0] !== -32768 ||
    r.samples[256] !== 256 ||
    r.samples.at(-1) !== 32767 ||
    r.shape[0] !== 127 ||
    r.shape[1] !== 2048 ||
    "timestamp" in r
  )
    throw Error("Native RF sample/ownership contract");
  return {
    signed16: true,
    fullWords: true,
    sourceOwnership: true,
    shape: true,
    noInventedClock: true,
    nativeConnection: false,
    vendorSdk: false,
    physicalHardware: false,
  };
}
