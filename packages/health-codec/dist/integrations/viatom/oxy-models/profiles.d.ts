/** One common Oxy selector table;family/gatt below are classic defaults. The explicit A5 binding selects E8FB separately.
 * SDK model labels do not identify firmware or prove transport compatibility. */
export declare const viatomOxyModelProfiles: Readonly<{
    readonly O2Ring: Readonly<{
        sdkModelId: 4;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly O2M: Readonly<{
        sdkModelId: 25;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly BabyO2: Readonly<{
        sdkModelId: 13;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly BabyO2N: Readonly<{
        sdkModelId: 29;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly O2BAND: Readonly<{
        sdkModelId: 2;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly WearO2: Readonly<{
        sdkModelId: 5;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly SleepU: Readonly<{
        sdkModelId: 6;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly Oxylink: Readonly<{
        sdkModelId: 10;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly KidsO2: Readonly<{
        sdkModelId: 11;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly Oxyfit: Readonly<{
        sdkModelId: 20;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly OxyRing: Readonly<{
        sdkModelId: 63;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly OxyU: Readonly<{
        sdkModelId: 69;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly CMRing: Readonly<{
        sdkModelId: 66;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2M-WPS": Readonly<{
        sdkModelId: 101;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "Oxyfit-WPS": Readonly<{
        sdkModelId: 112;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "KidsO2-WPS": Readonly<{
        sdkModelId: 113;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly O2RingF: Readonly<{
        sdkModelId: 203;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2Ring-RE": Readonly<{
        sdkModelId: 217;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "OxyU SE": Readonly<{
        sdkModelId: 225;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly SHQFlex: Readonly<{
        sdkModelId: 232;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "O2 Intg": Readonly<{
        sdkModelId: 233;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "MT PO2": Readonly<{
        sdkModelId: 242;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    readonly "MT PO4": Readonly<{
        sdkModelId: 243;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_CHECKO2 / BT_NAME_O2. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly O2: Readonly<{
        sdkModelId: 1;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_SLEEPO2 / BT_NAME_SPO2. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly SleepO2: Readonly<{
        sdkModelId: 3;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_RINGO2 / BT_NAME_RINGO2. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly O2NCI: Readonly<{
        sdkModelId: 48;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_BBSM_S1. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly "BBSM S1": Readonly<{
        sdkModelId: 64;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_AI_S100. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly "AI-S100": Readonly<{
        sdkModelId: 72;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_O2S. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly O2S: Readonly<{
        sdkModelId: 170;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_LEPU_PO6. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly "Lepu PO6": Readonly<{
        sdkModelId: 171;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_BM10. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly BM10: Readonly<{
        sdkModelId: 182;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_JFR1001. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly JFR1001: Readonly<{
        sdkModelId: 193;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_JFK1001. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly JFK1001: Readonly<{
        sdkModelId: 197;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_OMP. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly OMP: Readonly<{
        sdkModelId: 213;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
    /** Exact SDK label;MODEL_O2R_WAVE. Explicit selected protocol,not shipping-firmware acceptance. */
    readonly "O2R WAVE": Readonly<{
        sdkModelId: 222;
        family: "oxy";
        gatt: Readonly<{
            service: "14839ac4-7d7e-415c-9a42-167340cf2339";
            command: "8b00ace7-eb0b-49b0-bbe9-9aee0a26e1a3";
            response: "0734594a-a8e7-4b1a-a6b1-cd5243059a57";
            maxWriteBytes: 20;
            maxNotifyBytes: 65536;
        }>;
    }>;
}>;
