/** Original synthetic PE metadata only;not an executable vendor binary. */
export function telemedPeFixture(
  names = ["return_RF_data"],
  { architecture = "x64", forwarded = false } = {},
) {
  const bytes = new Uint8Array(0x3200),
    d = new DataView(bytes.buffer),
    u16 = (at, n) => d.setUint16(at, n, true),
    u32 = (at, n) => d.setUint32(at, n, true),
    plus = architecture !== "ia32",
    optional = 0x98;
  u16(0, 0x5a4d);
  u32(0x3c, 0x80);
  u32(0x80, 0x4550);
  u16(
    0x84,
    architecture === "ia32"
      ? 0x14c
      : architecture === "arm64"
        ? 0xaa64
        : 0x8664,
  );
  u16(0x86, 1);
  u16(0x94, plus ? 0xf0 : 0xe0);
  u16(0x96, 0x2000);
  u16(optional, plus ? 0x20b : 0x10b);
  u32(optional + 60, 0x200);
  u32(optional + (plus ? 108 : 92), 16);
  u32(optional + (plus ? 112 : 96), 0x1000);
  u32(optional + (plus ? 116 : 100), 0x2000);
  const section = optional + (plus ? 0xf0 : 0xe0);
  u32(section + 8, 0x3000);
  u32(section + 12, 0x1000);
  u32(section + 16, 0x3000);
  u32(section + 20, 0x200);
  u32(0x214, names.length);
  u32(0x218, names.length);
  u32(0x21c, 0x1040);
  u32(0x220, 0x1200);
  u32(0x224, 0x1400);
  let at = 0x800;
  for (const [nameIndex, name] of names.entries()) {
    u32(0x240 + nameIndex * 4, forwarded && nameIndex === 0 ? 0x2f00 : 0x3f00);
    u32(0x400 + nameIndex * 4, 0x1000 + at - 0x200);
    u16(0x600 + nameIndex * 2, nameIndex);
    const s = new TextEncoder().encode(name);
    bytes.set(s, at);
    at += s.length + 1;
  }
  if (forwarded) bytes.set(new TextEncoder().encode("OTHER.forwarded"), 0x2100);
  return bytes;
}
