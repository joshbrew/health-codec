import { type EdfDeviceOptions, type EdfMapping, type EdfSelection } from "../../files/edf-device.js";
declare const definitions: {
    readonly BRP: {
        readonly flow: {
            readonly metric: "respiration";
            readonly labels: readonly ["Flow", "Flow.40ms"];
        };
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "Press.40ms"];
        };
        /** Native numeric respiratory-event/trigger-cycle codes;not classified clinical events or boolean flags. */
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["Resp Event", "TrigCycEvt.40ms"];
        };
    };
    /** Newer stock AS11 standalone trigger/cycle code export;not a clinical event classifier. */
    readonly TCV: {
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["TrigCycEvt.40ms"];
        };
    };
    readonly PLD: {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
        /** Press.2s can be mode-dependent;this role deliberately makes no IPAP/therapy-mode claim. */
        readonly nativePressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Therapy Pres", "Press.2s"];
        };
        readonly leak: {
            readonly metric: "respiration";
            readonly labels: readonly ["Leak", "Leck", "Fuites", "Fuite", "Fuga", "Lekk", "Leak.2s"];
        };
        readonly respiratoryRate: {
            readonly metric: "respiration";
            readonly labels: readonly ["RR", "AF", "FR", "RespRate.2s"];
        };
        readonly minuteVentilation: {
            readonly metric: "respiration";
            readonly labels: readonly ["MV", "VM", "MinVent.2s"];
        };
        readonly tidalVolume: {
            readonly metric: "respiration";
            readonly labels: readonly ["Vt", "VC", "TidVol.2s"];
        };
        readonly inspiratoryExpiratoryRatio: {
            readonly metric: "respiration";
            readonly labels: readonly ["I:E", "IERatio.2s"];
        };
        readonly snore: {
            readonly metric: "respiration";
            readonly labels: readonly ["Snore", "Snore.2s"];
        };
        readonly flowLimitation: {
            readonly metric: "respiration";
            readonly labels: readonly ["FFL Index", "FlowLim.2s"];
        };
        readonly inspiratoryTime: {
            readonly metric: "respiration";
            readonly labels: readonly ["Ti", "B5ITime.2s", "Ti.2s"];
        };
        readonly expiratoryTime: {
            readonly metric: "respiration";
            readonly labels: readonly ["Te", "B5ETime.2s"];
        };
        readonly targetVentilation: {
            readonly metric: "respiration";
            readonly labels: readonly ["TgMV", "TgtVent.2s"];
        };
        readonly inspiratoryPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Insp Pres", "IPAP", "S.BL.IPAP", "S.S.IPAP"];
        };
        readonly expiratoryPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Exp Pres", "EprPress.2s", "EPAP", "S.BL.EPAP", "EPRPress.2s", "S.S.EPAP"];
        };
        readonly alveolarMinuteVentilation: {
            readonly metric: "respiration";
            readonly labels: readonly ["AlvMinVent.2s"];
        };
        readonly spontaneousCycleRatio: {
            readonly metric: "respiration";
            readonly labels: readonly ["CLRatio.2s"];
        };
        readonly spontaneousTriggerRatio: {
            readonly metric: "respiration";
            readonly labels: readonly ["TRRatio.2s"];
        };
    };
    readonly SAD: {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    };
    readonly SA2: {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    };
    readonly EVE: {};
    readonly CSL: {};
};
/** Discover selected roles/labels before reading a header;each selected index must match its exact native label. */
export declare const resmedEdfProfiles: Readonly<{
    readonly BRP: {
        readonly flow: {
            readonly metric: "respiration";
            readonly labels: readonly ["Flow", "Flow.40ms"];
        };
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "Press.40ms"];
        };
        /** Native numeric respiratory-event/trigger-cycle codes;not classified clinical events or boolean flags. */
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["Resp Event", "TrigCycEvt.40ms"];
        };
    };
    /** Newer stock AS11 standalone trigger/cycle code export;not a clinical event classifier. */
    readonly TCV: {
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["TrigCycEvt.40ms"];
        };
    };
    readonly PLD: {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
        /** Press.2s can be mode-dependent;this role deliberately makes no IPAP/therapy-mode claim. */
        readonly nativePressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Therapy Pres", "Press.2s"];
        };
        readonly leak: {
            readonly metric: "respiration";
            readonly labels: readonly ["Leak", "Leck", "Fuites", "Fuite", "Fuga", "Lekk", "Leak.2s"];
        };
        readonly respiratoryRate: {
            readonly metric: "respiration";
            readonly labels: readonly ["RR", "AF", "FR", "RespRate.2s"];
        };
        readonly minuteVentilation: {
            readonly metric: "respiration";
            readonly labels: readonly ["MV", "VM", "MinVent.2s"];
        };
        readonly tidalVolume: {
            readonly metric: "respiration";
            readonly labels: readonly ["Vt", "VC", "TidVol.2s"];
        };
        readonly inspiratoryExpiratoryRatio: {
            readonly metric: "respiration";
            readonly labels: readonly ["I:E", "IERatio.2s"];
        };
        readonly snore: {
            readonly metric: "respiration";
            readonly labels: readonly ["Snore", "Snore.2s"];
        };
        readonly flowLimitation: {
            readonly metric: "respiration";
            readonly labels: readonly ["FFL Index", "FlowLim.2s"];
        };
        readonly inspiratoryTime: {
            readonly metric: "respiration";
            readonly labels: readonly ["Ti", "B5ITime.2s", "Ti.2s"];
        };
        readonly expiratoryTime: {
            readonly metric: "respiration";
            readonly labels: readonly ["Te", "B5ETime.2s"];
        };
        readonly targetVentilation: {
            readonly metric: "respiration";
            readonly labels: readonly ["TgMV", "TgtVent.2s"];
        };
        readonly inspiratoryPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Insp Pres", "IPAP", "S.BL.IPAP", "S.S.IPAP"];
        };
        readonly expiratoryPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Exp Pres", "EprPress.2s", "EPAP", "S.BL.EPAP", "EPRPress.2s", "S.S.EPAP"];
        };
        readonly alveolarMinuteVentilation: {
            readonly metric: "respiration";
            readonly labels: readonly ["AlvMinVent.2s"];
        };
        readonly spontaneousCycleRatio: {
            readonly metric: "respiration";
            readonly labels: readonly ["CLRatio.2s"];
        };
        readonly spontaneousTriggerRatio: {
            readonly metric: "respiration";
            readonly labels: readonly ["TRRatio.2s"];
        };
    };
    readonly SAD: {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    };
    readonly SA2: {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    };
    readonly EVE: {};
    readonly CSL: {};
}>;
export type ResmedEdfKind = keyof typeof definitions;
type Table<K extends ResmedEdfKind> = (typeof definitions)[K];
export type ResmedEdfChannel<K extends ResmedEdfKind = ResmedEdfKind> = K extends ResmedEdfKind ? {
    [R in keyof Table<K>]: Table<K>[R] extends {
        labels: readonly (infer L)[];
    } ? {
        readonly role: R;
        readonly label: L;
        readonly signalIndex: number;
    } : never;
}[keyof Table<K>] : never;
type Metric<C> = C extends {
    role: infer R;
    label: infer L;
} ? {
    [K in ResmedEdfKind]: {
        [P in keyof Table<K>]: P extends R ? Table<K>[P] extends {
            metric: infer M;
            labels: readonly unknown[];
        } ? L extends Table<K>[P]["labels"][number] ? M : never : never : never;
    }[keyof Table<K>];
}[ResmedEdfKind] : never;
type Mapping<C> = {
    [M in Metric<C> & keyof EdfMapping]: readonly EdfSelection[];
};
type Events<K> = K extends "EVE" | "CSL" ? true : false;
export type ResmedEdfOptions<Input> = Omit<EdfDeviceOptions<Input>, "events" | "format" | "id">;
/** One explicitly chosen ResMed EDF file,one canonical record cursor.
 * Common getters only exist for selected signal roles;native .api.connection().metadata()/read() retain every channel.
 * EVE/CSL use an empty selection and expose uninterpreted EDF annotation events,including raw durations/bytes.
 * Host owns model/file provenance;labels alone do not authenticate a ResMed device or identify treatment mode.
 * Does not assemble nights,calculate AHI/sleep,repair headers,decode CRC or interpret settings.
 */
export declare function resmedEdfDevice<Input, const K extends ResmedEdfKind, const C extends readonly ResmedEdfChannel<K>[]>(kind: K, channels: C, options: ResmedEdfOptions<Input>): import("../../api/pull.js").PullDeviceDefinition<Input, import("../../files/edf-device.js").EdfConnection, import("../../files/edf-device.js").EdfReading, import("../../files/edf-device.js").EdfRoutes<Mapping<C[number]>, Events<K>>>;
export {};
