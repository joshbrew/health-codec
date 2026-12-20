/** Synthetic public SDK139 layouts, not captured hardware or an encrypted session. */
export function ventilatorInfo() {
  const b = new Uint8Array(47),
    d = new DataView(b.buffer);
  b.set([128, 1, 2, 3, 4, 5, 6, 7, 8]);
  b.set(new TextEncoder().encode(" CPAP   "), 9);
  b[17] = 255;
  b[18] = 165;
  b[19] = 166;
  d.setUint16(20, 65535, true);
  b.set([255, 128], 22);
  d.setUint16(24, 2024, true);
  b.set([2, 29, 23, 59, 58], 26);
  d.setUint16(31, 65535, true);
  b.set([1, 2, 3, 4], 33);
  b[37] = 7;
  b.set([32, 0, 83, 78, 49, 32, 0, 165, 166], 38);
  return b;
}
export function ventilatorMetadataBodies() {
  return {
    225: ventilatorInfo(),
    21: Uint8Array.of(
      65,
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      12,
      13,
      14,
      15,
      16,
      165,
    ),
    22: Uint8Array.of(1, 2, 3, 4, 5, 6, 7, 8, 9, 165),
    24: Uint8Array.of(5, 6, 7, 255, 255, 123, 255, 2, 4, 234, 165),
    32: Uint8Array.of(
      4,
      123,
      234,
      56,
      78,
      90,
      12,
      255,
      255,
      255,
      8,
      9,
      45,
      67,
      165,
    ),
    34: Uint8Array.of(1, 2, 255, 255, 5, 6, 7, 8, 9, 10, 165),
  };
}
export const ventilatorMetadataQueries = Object.freeze([
  ["info", "getInfo", 225, "info", 38],
  ["version-info", "getVersionInfo", 21, "version-info", 17],
  ["system-setting", "getSystemSetting", 22, "system-setting", 9],
  ["measure-setting", "getMeasureSetting", 24, "measure-setting", 10],
  [
    "ventilation-setting",
    "getVentilationSetting",
    32,
    "ventilation-setting",
    14,
  ],
  ["warning-setting", "getWarningSetting", 34, "warning-setting", 10],
]);
