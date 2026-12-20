/** Device-provided flags;no diagnostic inference. FF is poor signal before ordinary flags. */
export interface ViatomCheckmeEcgDiagnosis {
    readonly raw: number;
    readonly status: "regular" | "poor-signal" | "flags";
    readonly unknownBits: number;
    readonly highHeartRate: boolean;
    readonly lowHeartRate: boolean;
    readonly highQrs: boolean;
    readonly highSt: boolean;
    readonly lowSt: boolean;
    readonly irregular: boolean;
    readonly prematureBeat: boolean;
}
