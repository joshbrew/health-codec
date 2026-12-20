export declare const datexNumericFields: {
    readonly basic: {
        readonly ecg: readonly ["hr", "st1", "st2", "st3", "imp_rr"];
        readonly p1: readonly ["sys", "dia", "mean", "hr"];
        readonly p2: readonly ["sys", "dia", "mean", "hr"];
        readonly p3: readonly ["sys", "dia", "mean", "hr"];
        readonly p4: readonly ["sys", "dia", "mean", "hr"];
        readonly nibp: readonly ["sys", "dia", "mean", "hr"];
        readonly p5: readonly ["sys", "dia", "mean", "hr"];
        readonly p6: readonly ["sys", "dia", "mean", "hr"];
        readonly t1: readonly ["temp"];
        readonly t2: readonly ["temp"];
        readonly t3: readonly ["temp"];
        readonly t4: readonly ["temp"];
        readonly spo2: readonly ["SpO2", "pr", "ir_amp", "SO2"];
        readonly co2: readonly ["et", "fi", "rr", "amb_press"];
        readonly o2: readonly ["et", "fi"];
        readonly n2o: readonly ["et", "fi"];
        readonly aa: readonly ["et", "fi", "mac_sum"];
        readonly flowVolume: readonly ["rr", "ppeak", "peep", "pplat", "tv_insp", "tv_exp", "compliance", "mv_exp"];
        readonly cardiacWedge: readonly ["co", "blood_temp", "ref", "pcwp"];
        readonly nmt: readonly ["t1", "tratio", "ptc"];
        readonly ecgExtra: readonly ["hr_ecg", "hr_max", "hr_min"];
        readonly svo2: readonly ["svo2"];
    };
    readonly ext1: {
        readonly ecgArrhythmia: readonly ["hr", "rr_time", "pvc", "arrh_reserved"];
        readonly ecg12: readonly ["stI", "stII", "stIII", "stAVL", "stAVR", "stAVF", "stV1", "stV2", "stV3", "stV4", "stV5", "stV6"];
    };
    readonly ext2: {
        readonly nmt2: readonly ["reservedWord", "nmt_t1", "nmt_t2", "nmt_t3", "nmt_t4", "nmt_resv1", "nmt_resv2", "nmt_resv3", "nmt_resv4"];
        readonly eeg: readonly ["femg"];
        readonly bis: readonly ["bis", "sqi_val", "emg_val", "sr_val"];
        readonly entropy: readonly ["eeg_ent", "emg_ent", "bsr_ent"];
        readonly eeg2: readonly ["common_reference"];
    };
    readonly ext3: {
        readonly gasExchange: readonly ["vo2", "vco2", "ee", "rq"];
        readonly flowVolume2: readonly ["ipeep", "pmean", "raw", "mv_insp", "epeep", "mv_spont", "ie_ratio", "insp_time", "exp_time", "static_compliance", "static_pplat", "static_peepe", "static_peepi"];
        readonly balanceGas: readonly ["et", "fi"];
        readonly tonometry: readonly ["prco2", "pr_et", "pr_pa", "pa_delay", "phi", "phi_delay", "amb_press", "cpma"];
        readonly aa2: readonly ["mac_age_sum"];
    };
};
