import type { PhilipsSessionOptions } from "./session-types.js";
import { type SourceIdentity } from "../../core/index.js";
import type { OwnedFileInput } from "../../files/owned-input.js";
import type { PhilipsEventProfile, PhilipsEventDeviceOptions } from "./event-types.js";
import type { PhilipsReportKind, PhilipsReportProfileFor, PhilipsReportDeviceOptions } from "./report-types.js";
import type { PhilipsSignalKind, PhilipsSignalProfile, PhilipsSignalDeviceOptions } from "./signal-types.js";
import { type PhilipsPropertiesReadOptions, type PhilipsPropertiesDeviceOptions } from "./properties.js";
import type { PhilipsPrs1Selector, PhilipsPrs1DeviceOptions, PhilipsPrs1Metadata } from "./types.js";
export interface PhilipsCardFile {
    /** Host-selected relative path,forward slashes only. Never interpreted as a filesystem path. */
    readonly path: string;
    readonly size: number;
    /** Exclusive selected file;close resolves only after native cleanup acknowledges. */
    readonly open: (signal: AbortSignal) => OwnedFileInput | Promise<OwnedFileInput>;
}
export interface PhilipsCardOptions {
    readonly source: SourceIdentity;
    /** Explicit outer folder removed from every path. No automatic disk scan/root selection. */
    readonly rootPrefix?: string;
    /** Default10000,hard100000. */ readonly maxFiles?: number;
    /** Default512,hard4096 UTF8 bytes;at most64 segments,255bytes/segment. */ readonly maxPathBytes?: number;
    /** Default64GiB,hard2^48 bytes. */ readonly maxTotalBytes?: number;
    /** Default8GiB,hardMAX_SAFE_INTEGER. */ readonly maxFileBytes?: number;
}
export type PhilipsCardKind = "properties-text" | "properties-backup" | "properties-encrypted" | "prs1-chunks" | "encrypted-chunks" | "unknown";
export interface PhilipsCardItem {
    readonly path: string;
    readonly size: number;
    readonly availability: "present" | "empty";
    /** Filename/layout candidate only;does not assert file contents,model support or cryptographic integrity. */
    readonly kind: PhilipsCardKind;
    readonly machinePath?: string;
    readonly patientDirectory?: string;
    readonly extension?: number;
    /** Lexical filename stem only;properties.txt uses decimal names,PROP.TXT/PROP.BIN hexadecimal in the reference.
     * Neither interpretation authenticates the session;one file may contain different session IDs. */
    readonly filenameSession?: string;
    /** Explicit candidates only. An empty TXT does not trigger fallback or hide a malformed primary. */
    readonly backupCandidates?: readonly string[];
}
export interface PhilipsCardMachine {
    readonly path: string;
    readonly association: "same-selected-directory-only";
    readonly properties: readonly PhilipsCardItem[];
    readonly recordings: readonly PhilipsCardItem[];
}
export interface PhilipsCardInspectOptions extends Omit<PhilipsPrs1DeviceOptions<undefined>, "source" | "open"> {
    readonly signal?: AbortSignal;
}
export interface PhilipsCardInspection {
    readonly file: PhilipsCardItem;
    readonly source: Readonly<SourceIdentity>;
    /** Header only;no payload CRC/body read. Filename extension is an enforced selector,but filename session is not. */
    readonly metadata: PhilipsPrs1Metadata;
    readonly filenameFirstSession: "same-numeric-value" | "different-numeric-value" | "unresolved";
    /** Explicitly caller-selected radix;there is no automatic properties-file choice or root/device reassignment. */
    readonly filenameRadix: 10 | 16 | null;
    readonly close: {
        readonly forced: boolean;
    };
}
/** Metadata-only index of host-selected card/export handles. Exact paths,independent file leases and canonical parser/owner;
 * no filesystem scan,backup preference,properties-to-owner assignment,session merge,body inference or DS2 decryption.
 */
export declare function createPhilipsCard(input: readonly PhilipsCardFile[], configuration: PhilipsCardOptions): Readonly<{
    /** Explicit selected anchors/details,strict all-chunk CRC/EOF/cleanup and native-header/time evidence. No implicit scan,owner assignment or filename-ID joins. */
    sessions(settings: PhilipsSessionOptions): Promise<import("./session-types.js").PhilipsSessionReport>;
    /** Familiar finite getProfile/native api,with paths and common-clock assertion pinned at registration for worker/HTTP use. */
    sessionsDevice(settings: Omit<PhilipsSessionOptions, "signal">): import("../../api/pull.js").PullDeviceDefinition<undefined, import("./session-types.js").PhilipsSessionsConnection, import("./session-types.js").PhilipsSessionReport, {
        profile: {
            read: (c: import("./session-types.js").PhilipsSessionsConnection) => Promise<import("./session-types.js").PhilipsSessionReport>;
            select: (r: import("./session-types.js").PhilipsSessionReport) => import("./session-types.js").PhilipsSessionReport;
        };
    }>;
    source: Readonly<SourceIdentity>;
    inventory: readonly PhilipsCardItem[];
    machines: readonly PhilipsCardMachine[];
    totalBytes: number;
    /** Exact selected .002 native event profile;no automatic properties/session or clinical code-system lookup. */
    eventsDevice<const P extends PhilipsEventProfile, const S extends PhilipsPrs1Selector = {}>(path: string, profile: P, settings?: Omit<PhilipsEventDeviceOptions<undefined, S>, "source" | "open">): import("../../api/pull.js").PullDeviceDefinition<undefined, import("./event-types.js").PhilipsEventConnection<P, S & {
        readonly extension: number;
    }>, import("./event-types.js").PhilipsEventReading<P, S & {
        readonly extension: number;
    }>, {
        profile: {
            read: (c: import("./event-types.js").PhilipsEventConnection<P, S & {
                readonly extension: number;
            }>) => Promise<import("./event-types.js").PhilipsEventReading<P, S & {
                readonly extension: number;
            }>>;
            select: (r: import("./event-types.js").PhilipsEventReading<P, S & {
                readonly extension: number;
            }>) => import("./event-types.js").PhilipsEventBatch<P> | null;
        };
        events: {
            read: (c: import("./event-types.js").PhilipsEventConnection<P, S & {
                readonly extension: number;
            }>) => Promise<import("./event-types.js").PhilipsEventReading<P, S & {
                readonly extension: number;
            }>>;
            select: (r: import("./event-types.js").PhilipsEventReading<P, S & {
                readonly extension: number;
            }>) => import("../../api/types.js").HealthEventBatch<import("./event-types.js").PhilipsEventRecord<P>>;
        };
    }>;
    /** Exact .000/.001 selected report;reported settings do not acquire physiological getter aliases. */
    reportsDevice<const K extends PhilipsReportKind, const P extends PhilipsReportProfileFor<K>, const S extends PhilipsPrs1Selector = {}>(path: string, kind: K, profile: P, settings?: Omit<PhilipsReportDeviceOptions<undefined, S>, "source" | "open">): import("../../api/pull.js").PullDeviceDefinition<undefined, import("./report-types.js").PhilipsReportConnection<K, P, S & {
        readonly extension: number;
    }>, import("./report-types.js").PhilipsReportReading<K, P, S & {
        readonly extension: number;
    }>, {
        profile: {
            read: (c: import("./report-types.js").PhilipsReportConnection<K, P, S & {
                readonly extension: number;
            }>) => Promise<import("./report-types.js").PhilipsReportReading<K, P, S & {
                readonly extension: number;
            }>>;
            select: (r: import("./report-types.js").PhilipsReportReading<K, P, S & {
                readonly extension: number;
            }>) => import("./report-types.js").PhilipsReportBatch<K, P> | null;
        };
    }>;
    /** Exact selected plaintext TXT/BAK only. Malformed prefix and forced cleanup are returned with complete:false. */
    properties(path: string, settings?: PhilipsPropertiesReadOptions): Promise<{
        source: Readonly<SourceIdentity>;
        data: import("./properties.js").PhilipsProperties;
        close: {
            readonly forced: boolean;
        };
        complete: boolean;
        file: PhilipsCardItem;
    }>;
    /** Same properties through common getProfile(),with host-pinned path and no remote path access. */
    propertiesDevice(path: string, settings?: Omit<PhilipsPropertiesDeviceOptions, "source" | "open">): import("../../api/pull.js").PullDeviceDefinition<undefined, import("./properties.js").PhilipsPropertiesConnection, import("./properties.js").PhilipsPropertiesReading, {
        profile: {
            read: (c: import("./properties.js").PhilipsPropertiesConnection) => Promise<import("./properties.js").PhilipsPropertiesReading>;
            select: (r: import("./properties.js").PhilipsPropertiesReading) => import("./properties.js").PhilipsProperties;
        };
    }>;
    /** One header-only inspection;caller may explicitly choose decimal/hex filename comparison. No properties/body reads. */
    inspect(path: string, settings?: PhilipsCardInspectOptions & {
        readonly filenameRadix?: 10 | 16;
    }): Promise<PhilipsCardInspection>;
    /** Familiar finite chunk getter,exact file+extension pinned at registration;session stem and reported identity are never implicitly enforced. */
    device<const S extends PhilipsPrs1Selector = {}>(path: string, settings?: Omit<PhilipsPrs1DeviceOptions<undefined, S>, "source" | "open">): import("../../api/pull.js").PullDeviceDefinition<undefined, import("./types.js").PhilipsPrs1Connection<S & {
        readonly extension: number;
    }>, import("./types.js").PhilipsPrs1Reading<S & {
        readonly extension: number;
    }>, {
        profile: {
            read: (c: import("./types.js").PhilipsPrs1Connection<S & {
                readonly extension: number;
            }>) => Promise<import("./types.js").PhilipsPrs1Reading<S & {
                readonly extension: number;
            }>>;
            select: (r: import("./types.js").PhilipsPrs1Reading<S & {
                readonly extension: number;
            }>) => import("./types.js").PhilipsPrs1Chunk<S & {
                readonly extension: number;
            }> | null;
        };
    }>;
    /** Exact card-selected .005/.006 signals through the same file lease/owner. Profile/mode/extension are explicit host registration choices. */
    signalsDevice<const K extends PhilipsSignalKind, const P extends PhilipsSignalProfile, const S extends PhilipsPrs1Selector = {}>(path: string, kind: K, profile: P, settings?: Omit<PhilipsSignalDeviceOptions<undefined, S>, "source" | "open">): import("../../api/pull.js").PullDeviceDefinition<undefined, import("./signal-types.js").PhilipsSignalConnection<K, P, S & {
        readonly extension: number;
    }>, import("./signal-types.js").PhilipsSignalReading<K, P, S & {
        readonly extension: number;
    }>, {
        readonly profile: import("../../api/pull.js").PullRoute<import("./signal-types.js").PhilipsSignalConnection<K, P, S & {
            readonly extension: number;
        }>, import("./signal-types.js").PhilipsSignalReading<K, P, S & {
            readonly extension: number;
        }>> & {
            readonly select: (r: import("./signal-types.js").PhilipsSignalReading<K, P, S & {
                readonly extension: number;
            }>) => import("./signal-types.js").PhilipsSignalBatch<K, P> | null;
        };
    } & (K extends "waveform" ? {
        readonly respiration: import("../../api/pull.js").PullRoute<import("./signal-types.js").PhilipsSignalConnection<K, P, S & {
            readonly extension: number;
        }>, import("./signal-types.js").PhilipsSignalReading<K, P, S & {
            readonly extension: number;
        }>> & {
            readonly select: (r: import("./signal-types.js").PhilipsSignalReading<K, P, S & {
                readonly extension: number;
            }>) => import("./signal-types.js").PhilipsFlowSeries | null;
        };
        readonly pressure: import("../../api/pull.js").PullRoute<import("./signal-types.js").PhilipsSignalConnection<K, P, S & {
            readonly extension: number;
        }>, import("./signal-types.js").PhilipsSignalReading<K, P, S & {
            readonly extension: number;
        }>> & {
            readonly select: (r: import("./signal-types.js").PhilipsSignalReading<K, P, S & {
                readonly extension: number;
            }>) => import("./signal-types.js").PhilipsPressureSeries | null;
        };
    } : {
        readonly heartRate: import("../../api/pull.js").PullRoute<import("./signal-types.js").PhilipsSignalConnection<K, P, S & {
            readonly extension: number;
        }>, import("./signal-types.js").PhilipsSignalReading<K, P, S & {
            readonly extension: number;
        }>> & {
            readonly select: (r: import("./signal-types.js").PhilipsSignalReading<K, P, S & {
                readonly extension: number;
            }>) => import("./signal-types.js").PhilipsPulseSeries | null;
        };
        readonly oxygenSaturation: import("../../api/pull.js").PullRoute<import("./signal-types.js").PhilipsSignalConnection<K, P, S & {
            readonly extension: number;
        }>, import("./signal-types.js").PhilipsSignalReading<K, P, S & {
            readonly extension: number;
        }>> & {
            readonly select: (r: import("./signal-types.js").PhilipsSignalReading<K, P, S & {
                readonly extension: number;
            }>) => import("./signal-types.js").PhilipsOxygenSeries | null;
        };
    })>;
}>;
