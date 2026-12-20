import type { CortexObject } from './models.js';
/** Native stored marker, distinct from an EEG sample's marker metadata.
 * Source:https://emotiv.gitbook.io/cortex-api/markers/marker-object */
export interface CortexRecordMarker extends CortexObject {
    readonly uuid: string;
    readonly label: string;
    readonly value: string | number;
    readonly type?: 'instance' | 'interval' | (string & {});
    readonly port?: string;
    /** ISO date/time strings. injectMarker/updateMarker input instead uses UTC milliseconds. */
    readonly startDatetime?: string;
    readonly endDatetime?: string;
    readonly extras?: CortexObject;
}
/** Expected native record fields; availability varies by query/version/license. No timestamp/unit rewriting.
 * Source:https://emotiv.gitbook.io/cortex-api/records/record-object */
export interface CortexRecord extends CortexObject {
    readonly uuid: string;
    /** Native GUID, not the Launcher EmotivID username. */
    readonly ownerId?: string;
    readonly applicationId?: string;
    readonly applicationVersion?: string;
    readonly title?: string;
    readonly description?: string;
    readonly tags?: readonly string[];
    readonly experimentId?: number;
    /** Native ISO timestamps, retained as strings. */
    readonly startDatetime?: string;
    readonly endDatetime?: string;
    readonly licenseId?: string;
    readonly licenseScope?: readonly string[];
    readonly subject?: CortexObject & {
        readonly subjectName?: string;
    };
    /** Vendor upload policy; the adapter does not change it automatically. */
    readonly localOnly?: boolean;
    readonly headbandPosition?: 'back' | 'top' | (string & {}) | null;
    readonly markers?: readonly CortexRecordMarker[];
    readonly syncStatus?: CortexObject & {
        readonly status?: string;
        readonly percent?: number;
    };
    readonly demographics?: CortexObject;
}
/** Allowed names/values come from getDemographicAttributes, not a fixed population vocabulary. */
export interface CortexDemographicAttribute extends CortexObject {
    readonly name: string;
    readonly value: string;
}
/** Source:https://emotiv.gitbook.io/cortex-api/subjects/subject-object */
export interface CortexSubject extends CortexObject {
    readonly subjectName: string;
    readonly uuid?: string;
    /** Native YYYY-MM-DD string; no locale or timezone interpretation. */
    readonly dateOfBirth?: string;
    readonly sex?: 'M' | 'F' | 'U' | (string & {});
    readonly experimentsCount?: number;
    readonly countryCode?: string;
    readonly countryName?: string;
    readonly state?: string;
    readonly city?: string;
    readonly attributes?: readonly CortexDemographicAttribute[];
    readonly modifiedDatetime?: string;
}
/** Native query bounds; endpoints use the record's ISO date/time or numeric duration contract. */
export type CortexRange<T extends string | number> = CortexObject & {
    readonly from?: T;
    readonly to?: T;
};
/** Documented filters. Unknown future native fields remain JSON-typed.
 * Source:https://emotiv.gitbook.io/cortex-api/records/queryrecords */
export interface CortexRecordQuery extends CortexObject {
    readonly licenseId?: string;
    readonly applicationId?: string;
    readonly keyword?: string;
    readonly startDatetime?: CortexRange<string>;
    readonly modifiedDatetime?: CortexRange<string>;
    readonly duration?: CortexRange<number>;
}
/** Each object must have exactly one documented field at runtime. */
export type CortexRecordOrder = Readonly<Partial<Record<'title' | 'description' | 'startDatetime' | 'modifiedDatetime' | 'duration' | 'subjectName' | 'applicationId', 'ASC' | 'DESC'>>>;
/** Source:https://emotiv.gitbook.io/cortex-api/subjects/querysubjects */
export interface CortexSubjectQuery extends CortexObject {
    readonly uuid?: string;
    readonly subjectName?: string;
    readonly sex?: 'M' | 'F' | 'U';
    readonly countryCode?: string;
    readonly dateOfBirth?: CortexRange<string>;
    /** Search term keys map to the native list of fields to search. */
    readonly keyword?: Readonly<Record<string, readonly ('subjectName' | 'lastName' | 'email')[]>>;
}
/** Each object must have exactly one documented field at runtime. */
export type CortexSubjectOrder = Readonly<Partial<Record<'subjectName' | 'dateOfBirth', 'ASC' | 'DESC'>>>;
export type CortexRecordQueryResult = CortexObject & {
    readonly records?: readonly CortexRecord[];
    readonly count?: number;
    readonly limit?: number;
    readonly offset?: number;
};
export type CortexSubjectQueryResult = CortexObject & {
    readonly subjects?: readonly CortexSubject[];
    readonly count?: number;
    readonly limit?: number;
    readonly offset?: number;
};
