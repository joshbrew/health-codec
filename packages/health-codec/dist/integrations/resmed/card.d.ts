import { type SourceIdentity } from "../../core/index.js";
import { type EdfOwnedInput, type EdfContainer, type GzipOptions } from "../../files/edf-device.js";
import type { EdfHeader, EdfOptions } from "../../files/edf.js";
import { type ResmedEdfKind, type ResmedEdfChannel, type ResmedEdfOptions } from "./device.js";
import { type ResmedIdentificationReadOptions, type ResmedIdentificationDeviceOptions } from "./identification.js";
import { type ResmedStrOptions } from "./str.js";
import type { ResmedSessionOptions } from "./session-types.js";
import { type ResmedChecksumOptions, type ResmedChecksumReading } from "./sidecar.js";
export interface ResmedCardFile {
    /** Host-supplied relative path;forward slashes only. Never opened as a filesystem path by this module. */
    readonly path: string;
    readonly size: number;
    /** Exclusively owned range-readable handle;resolve close only after native cleanup acknowledges. No device/account lookup. */
    readonly open: (signal: AbortSignal) => EdfOwnedInput | Promise<EdfOwnedInput>;
}
export interface ResmedCardOptions {
    readonly source: SourceIdentity;
    /** Explicit outer folder removed from every path,e.g. browser selection's `SDCARD`. No automatic root guessing. */
    readonly rootPrefix?: string;
    readonly maxFiles?: number;
    readonly maxPathBytes?: number;
    readonly maxTotalBytes?: number;
    readonly maxFileBytes?: number;
}
export interface ResmedFilenameCalendar {
    readonly date: string;
    readonly time: string;
    readonly clock: "filename-local-no-timezone";
}
export type ResmedCardKind = ResmedEdfKind | "AEV" | "STR" | "identification-json" | "identification-tgt" | "checksum" | "unknown";
export interface ResmedCardItem {
    readonly path: string;
    readonly size: number;
    readonly kind: ResmedCardKind;
    readonly availability: "present" | "empty";
    /** Filename-declared wrapper only,not a content/integrity assertion. Unknown files are never automatically decoded. */
    readonly compression: "none" | "gzip";
    /** Candidate grouping only,not a verified session. Folder context stays part of the key. */
    readonly groupId?: string;
    readonly filenameStart?: ResmedFilenameCalendar;
    readonly folderDate?: string;
    /** Filename-related candidates only;no algorithm,verification or preferred copy is inferred. */
    readonly checksumCandidates?: readonly string[];
}
export interface ResmedCardGroup {
    readonly id: string;
    readonly association: "same-folder-and-filename-stamp-only";
    readonly filenameStart: ResmedFilenameCalendar;
    readonly files: readonly ResmedCardItem[];
}
export interface ResmedCardInspectOptions {
    readonly signal?: AbortSignal;
    readonly timeoutMs?: number;
    readonly closeTimeoutMs?: number;
    /** Upper limit on any EDF header byte range;default128KiB,256..1MiB. Samples are never read. */
    readonly maxHeaderBytes?: number;
    readonly parser?: Omit<EdfOptions, "signal">;
    /** Compressed exports require a complete bounded expansion even for header inspection;no random seek inside DEFLATE is invented. */
    readonly gzip?: GzipOptions;
}
export interface ResmedCardInspection {
    readonly file: ResmedCardItem;
    readonly header: EdfHeader;
    readonly container: EdfContainer;
    /** Comparison of printed fields only;no epoch,timezone or clock synchronization assertion. */
    readonly filenameHeaderCalendar: "same-printed-fields" | "different-printed-fields" | "unresolved";
    /** Sum of nominal record durations,not elapsed session duration;does not include EDF+D gaps. */
    readonly nominalRecordedSeconds: number;
    readonly close: {
        readonly forced: boolean;
    };
}
/** Bounded metadata-only index of a host-selected card/export. Does not scan disks,read samples,merge sessions or install backends.
 * Exact filename groups and independently inspected headers stay separate. Each file is leased until acknowledged cleanup.
 */
export declare function createResmedCard(input: readonly ResmedCardFile[], options: ResmedCardOptions): Readonly<{
    source: Readonly<SourceIdentity>;
    inventory: readonly ResmedCardItem[];
    groups: readonly Readonly<{
        id: string;
        association: "same-folder-and-filename-stamp-only";
        filenameStart: ResmedFilenameCalendar;
        files: readonly ResmedCardItem[];
    }>[];
    totalBytes: number;
    inspect: (name: string, inspection?: ResmedCardInspectOptions) => Promise<ResmedCardInspection>;
    /** Bounded sequential STR/identity/detail evidence. Requires an explicit full-date anchor and shared civil-clock declaration. */
    sessions: (settings: ResmedSessionOptions) => Promise<import("./session-types.js").ResmedSessionReport>;
    /** Same finite evidence as getProfile();host pins every path/clock option before remote setup. Cleanup must acknowledge before readiness. */
    sessionsDevice(settings: Omit<ResmedSessionOptions, "signal">): import("../../api/pull.js").PullDeviceDefinition<undefined, import("./session-types.js").ResmedSessionsConnection, import("./session-types.js").ResmedSessionReport, {
        profile: {
            read: (c: import("./session-types.js").ResmedSessionsConnection) => Promise<import("./session-types.js").ResmedSessionReport>;
            select: (r: import("./session-types.js").ResmedSessionReport) => import("./session-types.js").ResmedSessionReport;
        };
    }>;
    identification: (name?: string, inspection?: ResmedIdentificationReadOptions) => Promise<{
        source: SourceIdentity;
        data: import("./identification.js").ResmedJsonIdentification | import("./identification.js").ResmedTgtIdentification;
        close: {
            readonly forced: boolean;
        };
        complete: boolean;
        file: ResmedCardItem;
    }>;
    /** Bounded original .crc bytes. Verification remains explicitly unknown;filename companions are not checksum/ownership proof. */
    checksum(name: string, settings?: ResmedChecksumOptions): Promise<ResmedChecksumReading>;
    /** Same indexed file/source/lease,finite getProfile(); requires acknowledged native close before common readiness. */
    identificationDevice(name?: string, settings?: Omit<ResmedIdentificationDeviceOptions<undefined>, "source" | "open">): import("../../api/pull.js").PullDeviceDefinition<undefined, import("./identification.js").ResmedIdentificationConnection<import("./identification.js").ResmedJsonIdentification | import("./identification.js").ResmedTgtIdentification>, import("./identification.js").ResmedIdentificationReading<import("./identification.js").ResmedJsonIdentification | import("./identification.js").ResmedTgtIdentification>, {
        profile: {
            read: (c: import("./identification.js").ResmedIdentificationConnection<import("./identification.js").ResmedJsonIdentification | import("./identification.js").ResmedTgtIdentification>) => Promise<import("./identification.js").ResmedIdentificationReading<import("./identification.js").ResmedJsonIdentification | import("./identification.js").ResmedTgtIdentification>>;
            select: (r: import("./identification.js").ResmedIdentificationReading<import("./identification.js").ResmedJsonIdentification | import("./identification.js").ResmedTgtIdentification>) => import("./identification.js").ResmedJsonIdentification | import("./identification.js").ResmedTgtIdentification;
        };
    }>;
    /** Explicit STR/backup path; no newest-file guess or backup merging. Shares the card's pinned source and exclusive native-close lease. */
    strDevice(name: string, settings?: Omit<ResmedStrOptions<undefined>, "source" | "open">): import("../../api/pull.js").PullDeviceDefinition<undefined, import("./str.js").ResmedStrConnection, import("./str.js").ResmedStrReading, {
        profile: {
            read: (c: import("./str.js").ResmedStrConnection) => Promise<import("./str.js").ResmedStrReading>;
            select: (r: import("./str.js").ResmedStrReading) => import("./str.js").ResmedStrRecord | null;
        };
        respiration: {
            read: (c: import("./str.js").ResmedStrConnection) => Promise<import("./str.js").ResmedStrReading>;
            select: (r: import("./str.js").ResmedStrReading) => import("./str.js").ResmedStrSummary<"respiration">;
        };
        pressure: {
            read: (c: import("./str.js").ResmedStrConnection) => Promise<import("./str.js").ResmedStrReading>;
            select: (r: import("./str.js").ResmedStrReading) => import("./str.js").ResmedStrSummary<"pressure">;
        };
    }>;
    /** Sequential header-only evidence for one filename group. Stops after failed/forced cleanup;never opens the next file while native cleanup is unresolved. */
    inspectGroup(id: string, inspection?: ResmedCardInspectOptions): Promise<{
        group: Readonly<{
            id: string;
            association: "same-folder-and-filename-stamp-only";
            filenameStart: ResmedFilenameCalendar;
            files: readonly ResmedCardItem[];
        }>;
        files: ResmedCardInspection[];
        association: "filename-group-with-independent-header-evidence";
        complete: boolean;
    }>;
    /** Familiar typed getter handle over an exact indexed file;kind is checked against its filename profile. */
    device<const K extends ResmedEdfKind, const C extends readonly ResmedEdfChannel<K>[]>(name: string, kind: K, channels: C, settings?: Omit<ResmedEdfOptions<undefined>, "source" | "open">): import("../../api/pull.js").PullDeviceDefinition<undefined, import("../../files/edf-device.js").EdfConnection, import("../../files/edf-device.js").EdfReading, import("../../files/edf-device.js").EdfRoutes<{ [M_1 in (C[number] extends infer T ? T extends C[number] ? T extends {
        role: infer R;
        label: infer L;
    } ? ("flow" extends infer T_1 ? T_1 extends "flow" ? T_1 extends R ? {
        readonly flow: {
            readonly metric: "respiration";
            readonly labels: readonly ["Flow", "Flow.40ms"];
        };
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "Press.40ms"];
        };
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["Resp Event", "TrigCycEvt.40ms"];
        };
    }[T_1] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly flow: {
            readonly metric: "respiration";
            readonly labels: readonly ["Flow", "Flow.40ms"];
        };
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "Press.40ms"];
        };
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["Resp Event", "TrigCycEvt.40ms"];
        };
    }[T_1]["labels"][number] ? M : never : never : never : never : never) | ("maskPressure" extends infer T_2 ? T_2 extends "maskPressure" ? T_2 extends R ? {
        readonly flow: {
            readonly metric: "respiration";
            readonly labels: readonly ["Flow", "Flow.40ms"];
        };
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "Press.40ms"];
        };
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["Resp Event", "TrigCycEvt.40ms"];
        };
    }[T_2] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly flow: {
            readonly metric: "respiration";
            readonly labels: readonly ["Flow", "Flow.40ms"];
        };
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "Press.40ms"];
        };
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["Resp Event", "TrigCycEvt.40ms"];
        };
    }[T_2]["labels"][number] ? M : never : never : never : never : never) | ("respiratoryEventCodes" extends infer T_3 ? T_3 extends "respiratoryEventCodes" ? T_3 extends R ? {
        readonly flow: {
            readonly metric: "respiration";
            readonly labels: readonly ["Flow", "Flow.40ms"];
        };
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "Press.40ms"];
        };
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["Resp Event", "TrigCycEvt.40ms"];
        };
    }[T_3] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly flow: {
            readonly metric: "respiration";
            readonly labels: readonly ["Flow", "Flow.40ms"];
        };
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "Press.40ms"];
        };
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["Resp Event", "TrigCycEvt.40ms"];
        };
    }[T_3]["labels"][number] ? M : never : never : never : never : never) | ("alveolarMinuteVentilation" extends infer T_4 ? T_4 extends "alveolarMinuteVentilation" ? T_4 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_4] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_4]["labels"][number] ? M : never : never : never : never : never) | ("expiratoryPressure" extends infer T_5 ? T_5 extends "expiratoryPressure" ? T_5 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_5] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_5]["labels"][number] ? M : never : never : never : never : never) | ("expiratoryTime" extends infer T_6 ? T_6 extends "expiratoryTime" ? T_6 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_6] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_6]["labels"][number] ? M : never : never : never : never : never) | ("flowLimitation" extends infer T_7 ? T_7 extends "flowLimitation" ? T_7 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_7] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_7]["labels"][number] ? M : never : never : never : never : never) | ("inspiratoryExpiratoryRatio" extends infer T_8 ? T_8 extends "inspiratoryExpiratoryRatio" ? T_8 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_8] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_8]["labels"][number] ? M : never : never : never : never : never) | ("inspiratoryPressure" extends infer T_9 ? T_9 extends "inspiratoryPressure" ? T_9 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_9] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_9]["labels"][number] ? M : never : never : never : never : never) | ("inspiratoryTime" extends infer T_10 ? T_10 extends "inspiratoryTime" ? T_10 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_10] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_10]["labels"][number] ? M : never : never : never : never : never) | ("leak" extends infer T_11 ? T_11 extends "leak" ? T_11 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_11] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_11]["labels"][number] ? M : never : never : never : never : never) | ("maskPressure" extends infer T_12 ? T_12 extends "maskPressure" ? T_12 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_12] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_12]["labels"][number] ? M : never : never : never : never : never) | ("minuteVentilation" extends infer T_13 ? T_13 extends "minuteVentilation" ? T_13 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_13] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_13]["labels"][number] ? M : never : never : never : never : never) | ("nativePressure" extends infer T_14 ? T_14 extends "nativePressure" ? T_14 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_14] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_14]["labels"][number] ? M : never : never : never : never : never) | ("respiratoryRate" extends infer T_15 ? T_15 extends "respiratoryRate" ? T_15 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_15] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_15]["labels"][number] ? M : never : never : never : never : never) | ("snore" extends infer T_16 ? T_16 extends "snore" ? T_16 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_16] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_16]["labels"][number] ? M : never : never : never : never : never) | ("spontaneousCycleRatio" extends infer T_17 ? T_17 extends "spontaneousCycleRatio" ? T_17 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_17] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_17]["labels"][number] ? M : never : never : never : never : never) | ("spontaneousTriggerRatio" extends infer T_18 ? T_18 extends "spontaneousTriggerRatio" ? T_18 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_18] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_18]["labels"][number] ? M : never : never : never : never : never) | ("targetVentilation" extends infer T_19 ? T_19 extends "targetVentilation" ? T_19 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_19] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_19]["labels"][number] ? M : never : never : never : never : never) | ("tidalVolume" extends infer T_20 ? T_20 extends "tidalVolume" ? T_20 extends R ? {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_20] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly maskPressure: {
            readonly metric: "pressure";
            readonly labels: readonly ["Mask Pres", "MaskPress.2s"];
        };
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
    }[T_20]["labels"][number] ? M : never : never : never : never : never) | ("oxygenSaturation" extends infer T_21 ? T_21 extends "oxygenSaturation" ? T_21 extends R ? {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    }[T_21] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    }[T_21]["labels"][number] ? M : never : never : never : never : never) | ("pulse" extends infer T_22 ? T_22 extends "pulse" ? T_22 extends R ? {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    }[T_22] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    }[T_22]["labels"][number] ? M : never : never : never : never : never) | ("oxygenSaturation" extends infer T_23 ? T_23 extends "oxygenSaturation" ? T_23 extends R ? {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    }[T_23] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    }[T_23]["labels"][number] ? M : never : never : never : never : never) | ("pulse" extends infer T_24 ? T_24 extends "pulse" ? T_24 extends R ? {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    }[T_24] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly pulse: {
            readonly metric: "heartRate";
            readonly labels: readonly ["Pulse", "Puls", "Pouls", "Pols", "Pulse.1s", "Nabiz"];
        };
        readonly oxygenSaturation: {
            readonly metric: "oxygenSaturation";
            readonly labels: readonly ["SpO2", "SpO2.1s"];
        };
    }[T_24]["labels"][number] ? M : never : never : never : never : never) | ("respiratoryEventCodes" extends infer T_25 ? T_25 extends "respiratoryEventCodes" ? T_25 extends R ? {
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["TrigCycEvt.40ms"];
        };
    }[T_25] extends {
        metric: infer M;
        labels: readonly unknown[];
    } ? L extends {
        readonly respiratoryEventCodes: {
            readonly metric: "respiration";
            readonly labels: readonly ["TrigCycEvt.40ms"];
        };
    }[T_25]["labels"][number] ? M : never : never : never : never : never) : never : never : never) & import("../../files/edf-device.js").EdfMetric]: readonly import("../../files/edf-device.js").EdfSelection[]; }, K extends "CSL" | "EVE" ? true : false>>;
}>;
