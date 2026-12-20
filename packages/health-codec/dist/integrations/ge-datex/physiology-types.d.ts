import type { DatexDescriptor } from "./types.js";
export interface DatexGroupHeader {
    /** Original unsigned status bits; no per-channel quality/validity inference. */
    readonly status: number;
    readonly label: number;
}
/** Numeric words retain native signed16-bit values. No scaling or special-word filtering. */
export interface DatexGroup<V extends object> {
    readonly raw: Uint8Array;
    readonly header: DatexGroupHeader | undefined;
    readonly values: Readonly<V>;
    /** Exact unassigned bytes in this group, if any. */
    readonly reserved: Uint8Array;
}
type Words<K extends string> = DatexGroup<Readonly<Record<K, number>>>;
export type DatexPressureGroup = Words<"sys" | "dia" | "mean" | "hr">;
export type DatexTemperatureGroup = Words<"temp">;
export interface DatexBasicData {
    readonly ecg: Words<"hr" | "st1" | "st2" | "st3" | "imp_rr">;
    readonly p1: DatexPressureGroup;
    readonly p2: DatexPressureGroup;
    readonly p3: DatexPressureGroup;
    readonly p4: DatexPressureGroup;
    readonly nibp: DatexPressureGroup;
    readonly t1: DatexTemperatureGroup;
    readonly t2: DatexTemperatureGroup;
    readonly t3: DatexTemperatureGroup;
    readonly t4: DatexTemperatureGroup;
    readonly spo2: Words<"SpO2" | "pr" | "ir_amp" | "SO2">;
    readonly co2: Words<"et" | "fi" | "rr" | "amb_press">;
    readonly o2: Words<"et" | "fi">;
    readonly n2o: Words<"et" | "fi">;
    readonly aa: Words<"et" | "fi" | "mac_sum">;
    readonly flowVolume: Words<"rr" | "ppeak" | "peep" | "pplat" | "tv_insp" | "tv_exp" | "compliance" | "mv_exp">;
    readonly cardiacWedge: Words<"co" | "blood_temp" | "ref" | "pcwp">;
    readonly nmt: Words<"t1" | "tratio" | "ptc">;
    /** This group has no status/label header. */
    readonly ecgExtra: Words<"hr_ecg" | "hr_max" | "hr_min">;
    readonly svo2: Words<"svo2">;
    readonly p5: DatexPressureGroup;
    readonly p6: DatexPressureGroup;
    readonly reserved: Uint8Array;
}
export interface DatexExt1Data {
    /** arrh_reserved remains the unsigned32-bit native word from the pinned layout. */
    readonly ecgArrhythmia: DatexGroup<{
        hr: number;
        rr_time: number;
        pvc: number;
        arrh_reserved: number;
    }>;
    readonly ecg12: Words<"stI" | "stII" | "stIII" | "stAVL" | "stAVR" | "stAVF" | "stV1" | "stV2" | "stV3" | "stV4" | "stV5" | "stV6">;
    /** Newer versions may assign these bytes. The selected legacy layout does not invent fields. */
    readonly reserved: Uint8Array;
}
export interface DatexEegChannel {
    readonly raw: Uint8Array;
    readonly ampl: number;
    readonly sef: number;
    readonly mf: number;
    readonly delta_proc: number;
    readonly theta_proc: number;
    readonly alpha_proc: number;
    readonly beta_proc: number;
    readonly bsr: number;
}
export interface DatexExt2Data {
    /** The first word is reserved in the pinned legacy layout; it is not silently relabeled as a newer count. */
    readonly nmt2: Words<"reservedWord" | "nmt_t1" | "nmt_t2" | "nmt_t3" | "nmt_t4" | "nmt_resv1" | "nmt_resv2" | "nmt_resv3" | "nmt_resv4">;
    readonly eeg: DatexGroup<{
        femg: number;
        channels: readonly [
            DatexEegChannel,
            DatexEegChannel,
            DatexEegChannel,
            DatexEegChannel
        ];
    }>;
    readonly bis: Words<"bis" | "sqi_val" | "emg_val" | "sr_val">;
    readonly entropy: Words<"eeg_ent" | "emg_ent" | "bsr_ent">;
    readonly reserved1: Uint8Array;
    readonly eeg2: DatexGroup<{
        common_reference: number;
        montage: readonly [
            number,
            number,
            number,
            number,
            number,
            number,
            number,
            number
        ];
    }>;
    readonly reserved: Uint8Array;
}
export interface DatexExt3Data {
    readonly gasExchange: Words<"vo2" | "vco2" | "ee" | "rq">;
    readonly flowVolume2: Words<"ipeep" | "pmean" | "raw" | "mv_insp" | "epeep" | "mv_spont" | "ie_ratio" | "insp_time" | "exp_time" | "static_compliance" | "static_pplat" | "static_peepe" | "static_peepi">;
    readonly balanceGas: Words<"et" | "fi">;
    readonly tonometry: Words<"prco2" | "pr_et" | "pr_pa" | "pa_delay" | "phi" | "phi_delay" | "amb_press" | "cpma">;
    readonly aa2: Words<"mac_age_sum">;
    readonly reserved: Uint8Array;
}
export interface DatexPhysiologyDataMap {
    readonly basic: DatexBasicData;
    readonly ext1: DatexExt1Data;
    readonly ext2: DatexExt2Data;
    readonly ext3: DatexExt3Data;
}
export type DatexPhysiologyClass = keyof DatexPhysiologyDataMap;
interface PhysiologyBase {
    readonly kind: "physiology";
    readonly descriptor: DatexDescriptor;
    readonly raw: Uint8Array;
    /** Native physiological record time, distinct from the enclosing transmission time. */
    readonly timeSeconds: number;
    readonly body: Uint8Array;
    readonly marker: number;
    readonly reserved: number;
    /** Exact native footer, including unassigned low/high bits. Class is bits8..11. */
    readonly classWord: number;
    readonly classId: number;
}
export type DatexPhysiology = PhysiologyBase & ({
    [C in DatexPhysiologyClass]: {
        readonly class: C;
        readonly data: DatexPhysiologyDataMap[C];
    };
}[DatexPhysiologyClass] | {
    readonly class: "unknown";
    readonly data: undefined;
});
export {};
