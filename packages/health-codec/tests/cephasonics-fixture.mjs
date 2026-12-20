/** Independent scalar bit-address writer:no inverse of the decoder's grouped-byte algorithm. */
export function encodeChcap(beams, samples, value) {
  const raw = new Uint8Array(beams * samples * 96),
    physical = [...Array(16)].map(
      (_, g) => (g < 4 ? g : g < 8 ? g + 4 : g < 12 ? g - 4 : g) * 4,
    );
  for (let b = 0; b < beams; b++)
    for (let s = 0; s < samples; s++)
      for (let g = 0; g < 16; g++)
        for (let k = 0; k < 4; k++) {
          const n = value(b, physical[g] + k, s) & 4095,
            start = ((b * samples + s) * 16 + g) * 48 + k * 12;
          for (let bit = 0; bit < 12; bit++)
            if (n & (1 << bit))
              raw[(start + bit) >> 3] |= 1 << ((start + bit) & 7);
        }
  return raw;
}
