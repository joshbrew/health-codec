import type { ThinkGearObject, ThinkGearTelemetry, ThinkGearUser, ThinkGearJsonFrame } from './models.js';
/** App key is a40-hex application identifier,not an OAuth token or proof of headset/person identity. */
export type ThinkGearAuthorization = {
    readonly appName: string;
    readonly appKey: string;
    readonly mode?: 'required';
} | {
    readonly appName: string; /** Explicit old TGC compatibility; no authorization request/proof and never an automatic fallback. */
    readonly mode: 'legacy-no-auth';
};
export interface ThinkGearRecordingSelection {
    readonly rawEeg?: boolean;
    readonly poorSignalLevel?: boolean;
    readonly eSense?: boolean;
    readonly eegPower?: boolean;
    readonly blinkStrength?: boolean;
}
/** Scoped parameters: applicationName/getUsers/getSessionIds are bound to the setup application. */
export interface ThinkGearConnectorParams {
    /** Legacy configuration is not acknowledged. Only documented JSON/EventListener modes are offered. */
    readonly configure: {
        readonly format: 'Json' | 'EventListener';
        readonly enableRawOutput?: boolean;
    };
    /** Explicit server-side recording. The service does not acknowledge start; availability is server-specific. */
    readonly startRecording: {
        readonly record: ThinkGearRecordingSelection;
    };
    readonly stopRecording: Readonly<Record<string, never>>;
    readonly cancelRecording: Readonly<Record<string, never>>;
    /** Native timestamp unit/epoch is unspecified; the server also records a timestamp. */
    readonly recordEvent: {
        readonly eventType: 'generic';
        readonly eventData: ThinkGearObject;
        readonly time?: number;
    } | {
        readonly eventType: 'question';
        readonly eventData: ThinkGearObject & {
            readonly question: string;
            readonly answer: string;
            readonly userAnswer: string;
            readonly result: boolean;
        };
        readonly time?: number;
    };
    readonly getSessionIds: Readonly<Record<string, never>>;
    /** Requires EventListener mode. Native history may exceed message/interleaving caps; explicit bounded reads only. */
    readonly getSession: {
        readonly sessionId: number;
    };
    readonly getApplications: Readonly<Record<string, never>>;
    readonly setUser: {
        readonly userName: string;
        readonly userId?: number;
    };
    readonly getUsers: Readonly<Record<string, never>>;
    readonly deleteUser: {
        readonly userName: string;
        readonly userId: number;
    };
}
export interface ThinkGearConnectorReplies {
    readonly stopRecording: ThinkGearObject & {
        readonly status: 'recordingStopped';
        readonly sessionId: number;
        readonly filePath: string;
    };
    readonly cancelRecording: ThinkGearObject & {
        readonly status: 'canceled';
    };
    readonly getSessionIds: ThinkGearObject & {
        readonly availableSessionIds: readonly (ThinkGearObject & {
            readonly sessionId: number;
            readonly timeStamp: number;
        })[] | null;
    };
    readonly getSession: ThinkGearObject & {
        readonly sessionId: number;
        readonly data: readonly ThinkGearTelemetry[];
    };
    readonly getApplications: ThinkGearObject & {
        readonly appNames: readonly string[] | null;
    };
    readonly setUser: ThinkGearObject & {
        readonly setUserSuccess: ThinkGearUser;
    };
    readonly getUsers: ThinkGearObject & {
        readonly users: readonly ThinkGearUser[];
    };
    readonly deleteUser: ThinkGearObject & {
        readonly deleteUserSuccess: ThinkGearUser;
    };
}
export type ThinkGearConnectorMethod = keyof ThinkGearConnectorParams;
export type ThinkGearConnectorResult<M extends ThinkGearConnectorMethod> = M extends keyof ThinkGearConnectorReplies ? {
    readonly acknowledged: true;
    readonly reply: Omit<ThinkGearJsonFrame, 'native'> & {
        readonly native: ThinkGearConnectorReplies[M];
    };
    /** Unmodified messages encountered before the matching native reply. No hidden live telemetry discard. */
    readonly interleaved: readonly ThinkGearJsonFrame[];
} : {
    readonly sent: true;
    readonly acknowledged: false;
};
