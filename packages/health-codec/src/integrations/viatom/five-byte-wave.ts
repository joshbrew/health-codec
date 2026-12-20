/** Internal owned-body projection shared by classic PC and PF10AW1 protocols. Rate/validity remain device policy. */
export function projectViatomByteWave(raw: Uint8Array, count = raw.length) {
  const sourceSamples = raw.slice(0, count);
  return {
    sourceSamples,
    samples: sourceSamples.map((n) => n & 127),
    highBits: sourceSamples.map((n) => n >>> 7),
    extensions: raw.slice(count),
  };
}

/** Fixed classic prefix;bytes beyond five remain extensions,not additional samples. */
export function projectViatomFiveByteWave(raw: Uint8Array) {
  return projectViatomByteWave(raw, 5);
}
