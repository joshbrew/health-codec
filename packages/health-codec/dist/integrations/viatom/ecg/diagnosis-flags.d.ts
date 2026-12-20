/** Shared documented low11 ECG result bits. The caller owns each product's special-word policy;no clinical interpretation. */
export declare function viatomEcgDiagnosisFlags(result: number, enabled: boolean): {
    isFastHr: boolean;
    isSlowHr: boolean;
    isIrregular: boolean;
    isPvcs: boolean;
    isHeartPause: boolean;
    isFibrillation: boolean;
    isWideQrs: boolean;
    isProlongedQtc: boolean;
    isShortQtc: boolean;
    isStElevation: boolean;
    isStDepression: boolean;
    unknownBits: number;
};
