import type * as Native from './expected-withings.js';
/** Withings status envelope is checked by the adapter; archive snapshots retain its native body. */
type Body<K extends keyof Native.WithingsWireResponses> = Native.WithingsWireResponses[K] extends {
    readonly body?: infer B;
} ? NonNullable<B> : unknown;
/** Native resource plus the original page metadata. Values still use Withings' type/unit exponent; no multiplication is performed here. */
export interface WithingsStoredRecord<NativeRecord> {
    readonly record: NativeRecord;
    readonly meta: Readonly<Record<string, unknown>>;
}
/** Whole-window sparse series; requestWindow is the adapter's query window in Unix seconds, not an inferred observation time. */
export interface WithingsStoredWindow<Response> {
    readonly response: Response;
    readonly requestWindow: {
        readonly startdate: number;
        readonly enddate: number;
        readonly hash_deviceid?: string;
    };
}
/** Actual archive shapes. These intentionally differ from the untouched status/body wire envelope catalog. */
export interface WithingsRecordOutputs {
    readonly measurements: WithingsStoredRecord<Native.WithingsWiremeasuregrp_object>;
    readonly 'measurement-objectives': WithingsStoredRecord<Native.WithingsWiremeasuregrp_object>;
    readonly 'daily-activity': WithingsStoredRecord<Native.WithingsWireactivity_object>;
    readonly workouts: WithingsStoredRecord<Native.WithingsWireworkout_object>;
    readonly 'sleep-summary': WithingsStoredRecord<Native.WithingsWiresleep_summary_object>;
    readonly 'intraday-activity': WithingsStoredWindow<Body<'measurev2-getintradayactivity'>>;
    readonly 'sleep-series': WithingsStoredWindow<Body<'sleepv2-get'>>;
    readonly 'survey-answers': WithingsStoredWindow<Body<'answersv2-get'>>;
    readonly 'raw-ppg': WithingsStoredWindow<Body<'rawdatav2-get'>>;
    readonly 'raw-accelerometer': WithingsStoredWindow<Body<'rawdatav2-get'>>;
    readonly 'heart-recordings': WithingsStoredRecord<Native.WithingsWireheart_measurement_object>;
    readonly 'stethoscope-recordings': WithingsStoredRecord<Native.WithingsWirestetho_measurement_object>;
    readonly 'ecg-signals': Body<'heartv2-get'> & {
        readonly signalid: string;
    };
    readonly 'stethoscope-signals': Body<'stethov2-get'> & {
        readonly signalid: string;
    };
    readonly devices: Body<'userv2-getdevice'>;
    readonly goals: Body<'userv2-getgoals'>;
    readonly profile: Body<'userv2-get'>;
    readonly 'device-features': Body<'devicev2-getfeatures'>;
    readonly 'survey-definitions': Body<'surveyv2-get'>;
    readonly 'survey-catalog': Native.WithingsWiresurvey_list;
    readonly subscriptions: Body<'notify-list'> & {
        readonly profiles: readonly (Native.WithingsWirenotify_object & {
            readonly callback_query_redacted: true;
        })[];
    };
    readonly 'subscriptions-detail': Body<'notify-get'> & {
        readonly callback_query_redacted: true;
    };
    readonly 'subscriptions-create': {
        readonly appli: number;
        readonly state: 'subscribed';
        readonly callbackurl: string;
    };
    readonly 'subscriptions-remove': {
        readonly appli: number;
        readonly state: 'removed';
        readonly callbackurl: string;
    };
}
export {};
