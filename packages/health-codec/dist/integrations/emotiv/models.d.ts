/** Cortex native JSON values. Undefined represents an absent extension, never a fabricated measurement. */
export type CortexJson = null | boolean | number | string | readonly CortexJson[] | CortexObject;
export interface CortexObject {
    readonly [key: string]: CortexJson | undefined;
}
export interface CortexInfo extends CortexObject {
    readonly version: string;
    readonly buildDate?: string;
    readonly buildNumber?: string;
}
export interface CortexProfile extends CortexObject {
    readonly name: string;
    readonly uuid?: string;
    readonly readOnly?: boolean;
    readonly eegChannels?: readonly string[];
}
export interface CortexUserLogin extends CortexObject {
    readonly username: string;
    readonly currentOSUId: string;
    readonly currentOSUsername?: string;
    readonly loggedInOSUId: string;
    readonly loggedInOSUsername?: string;
    readonly lastLoginTime?: string;
}
export interface CortexAccess extends CortexObject {
    readonly accessGranted: boolean;
    readonly message: string;
}
export interface CortexWarning extends CortexObject {
    readonly code: number;
    readonly message: CortexJson;
}
export interface CortexAuthorization extends CortexObject {
    readonly cortexToken: string;
    readonly warning?: CortexWarning;
}
export interface CortexLicenseAgreement extends CortexObject {
    readonly accepted?: boolean;
    readonly licenseUrl?: string;
}
export interface CortexUserInformation extends CortexObject {
    readonly username: string;
    readonly firstName: string;
    readonly lastName: string;
    readonly licenseAgreement: CortexLicenseAgreement;
}
export interface CortexHeadsetSettings extends CortexObject {
    readonly eegRate?: number;
    readonly eegRes?: number;
    readonly memsRate?: number;
    readonly memsRes?: number;
    readonly mode?: string;
}
export interface CortexHeadset extends CortexObject {
    readonly id: string;
    readonly status: 'discovered' | 'connecting' | 'connected' | (string & {});
    readonly connectedBy?: 'bluetooth' | 'dongle' | 'usb cable' | 'extender' | (string & {});
    readonly dongle?: string;
    readonly firmware?: string;
    readonly sensors: readonly string[];
    readonly motionSensors?: readonly string[];
    readonly settings: CortexHeadsetSettings;
    readonly customName?: string;
    readonly flexMappings?: CortexObject;
    readonly headbandPosition?: string | null;
}
export interface CortexSession extends CortexObject {
    readonly id: string;
    readonly owner: string;
    readonly appId: string;
    readonly headset: CortexHeadset;
    readonly status: 'opened' | 'activated' | 'closed' | (string & {});
    readonly license?: string;
    readonly started?: string;
    readonly stopped?: string;
    readonly streams: readonly string[];
    readonly recordIds?: readonly string[];
    readonly recording?: boolean;
}
export declare const cortexStreams: readonly ['eeg', 'mot', 'dev', 'eq', 'pow', 'met', 'com', 'fac', 'sys'];
export type CortexStream = typeof cortexStreams[number];
/** Descriptor labels can themselves be nested arrays (notably contact quality). Never flatten/reorder them. */
export type CortexColumn = string | readonly CortexColumn[];
export interface CortexDescriptor extends CortexObject {
    readonly streamName: CortexStream;
    readonly cols: readonly CortexColumn[];
    readonly sid: string;
}
export interface CortexStreamFailure extends CortexObject {
    readonly streamName: string;
    readonly code: number;
    readonly message: string;
}
export interface CortexSubscribeResult extends CortexObject {
    readonly success: readonly CortexDescriptor[];
    readonly failure: readonly CortexStreamFailure[];
}
export interface CortexUnsubscribeResult extends CortexObject {
    readonly success: readonly {
        readonly streamName: string;
    }[];
    readonly failure: readonly CortexStreamFailure[];
}
export interface CortexMarker extends CortexObject {
    readonly applicationId?: string;
    readonly recordId?: string;
    readonly markerId?: string;
    readonly value: string | number;
    readonly label: string;
    readonly port?: string;
    readonly isStop?: boolean;
}
export interface CortexStreamValues {
    /** Numeric sensor µV/counter/quality/interpolation fields and native marker arrays, ordered by returned cols. */
    readonly eeg: readonly (number | readonly CortexMarker[])[];
    readonly mot: readonly number[];
    readonly dev: readonly (number | readonly number[])[];
    readonly eq: readonly number[];
    readonly pow: readonly number[];
    /** Native estimate values can be null; .isActive flags are boolean. Do not replace null with zero. */
    readonly met: readonly (number | boolean | null)[];
    readonly com: readonly (string | number)[];
    readonly fac: readonly (string | number)[];
    /** Native training/detection system events; cols are not a fixed sensor table. */
    readonly sys: readonly CortexJson[];
}
export type CortexSample<K extends CortexStream = CortexStream> = K extends CortexStream ? CortexObject & {
    readonly sid: string; /** Native UTC seconds, not milliseconds or an LSL clock. */
    readonly time: number;
} & {
    readonly [P in K]: CortexStreamValues[P];
} : never;
export interface CortexSuccess<T> {
    readonly jsonrpc: '2.0';
    readonly id: string;
    readonly result: T;
    readonly [field: string]: unknown;
}
export interface CortexReply<T> {
    readonly result: T; /** Original parsed JSON-RPC envelope and original text, without reshaping. */
    readonly raw: CortexSuccess<T>;
    readonly text: string;
}
export interface CortexNativeError {
    readonly code: number;
    readonly message: string;
    readonly data?: CortexJson;
}
export declare class CortexError extends Error {
    readonly code: 'input' | 'format' | 'transport' | 'closed' | 'aborted' | 'deadline' | 'capacity' | 'busy' | 'rpc' | 'identity' | 'ownership' | 'subscription' | 'clock' | 'unsupported';
    readonly native?: CortexNativeError | undefined;
    constructor(code: 'input' | 'format' | 'transport' | 'closed' | 'aborted' | 'deadline' | 'capacity' | 'busy' | 'rpc' | 'identity' | 'ownership' | 'subscription' | 'clock' | 'unsupported', native?: CortexNativeError | undefined);
}
/** Setup action is explicit; no account password/login is implemented by Cortex itself. */
export declare class CortexWorkflowError extends Error {
    readonly action: 'login' | 'approval' | 'eula' | 'headset' | 'license';
    constructor(action: 'login' | 'approval' | 'eula' | 'headset' | 'license');
}
