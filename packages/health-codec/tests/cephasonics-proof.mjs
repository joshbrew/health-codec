/** Original synthetic proof:no runtime source/SDK/CUDA. */
export async function proveCephasonics(load) {
  const { decodeCephasonicsChcap12: decode } = await load(),
    bytes = new Uint8Array(96),
    output = new Int16Array(64);
  bytes.set([0, 8, 128, 255, 255, 127]); // -2048,-2048,-1,2047 in the first four channels.
  const r = decode(bytes, { beams: 1, samples: 1, output });
  if (
    r.samples[0] !== -2048 ||
    r.samples[1] !== -2048 ||
    r.samples[2] !== -1 ||
    r.samples[3] !== 2047
  )
    throw Error("Native signed12 packing");
  bytes.fill(0);
  if (r.raw[1] !== 8 || r.samples !== output || r.retainedBytes !== 224)
    throw Error("Ownership/reuse");
  const row = new Uint8Array(96);
  row[4 * 6] = 17; // Group4 maps to physical channel32.
  const mapped = decode(row, { beams: 1, samples: 1, output });
  if (mapped.samples[32] !== 17 || mapped.samples[16] !== 0)
    throw Error("Physical channel map");
  let rejected = false;
  try {
    decode(row, { beams: 1, samples: 1, maxRetainedBytes: 223 });
  } catch (e) {
    rejected = e.code === "capacity";
  }
  if (!rejected) throw Error("Retained bytes");
  return {
    signed12: true,
    channelPermutation: true,
    rawOwned: true,
    explicitOutputReuse: true,
    retainedByteBudget: true,
    noInventedClock: !("timestamp" in r),
    nativeSdk: false,
    cudaBackend: false,
    physicalHardware: false,
  };
}
