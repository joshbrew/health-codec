/** Shared documented low11 ECG result bits. The caller owns each product's special-word policy;no clinical interpretation. */
export function viatomEcgDiagnosisFlags(result: number, enabled: boolean) {
  const bit = (n: number) => enabled && !!(result & (1 << n));
  return {
    isFastHr: bit(0),
    isSlowHr: bit(1),
    isIrregular: bit(2),
    isPvcs: bit(3),
    isHeartPause: bit(4),
    isFibrillation: bit(5),
    isWideQrs: bit(6),
    isProlongedQtc: bit(7),
    isShortQtc: bit(8),
    isStElevation: bit(9),
    isStDepression: bit(10),
    unknownBits: enabled ? (result & ~0x7ff) >>> 0 : 0,
  };
}
