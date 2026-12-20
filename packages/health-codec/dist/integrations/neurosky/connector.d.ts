import { type ThinkGearPortOptions } from './port-session.js';
import { type ThinkGearConnectorBatch, type ThinkGearCloseReport } from './models.js';
import type { ThinkGearAuthorization, ThinkGearConnectorParams, ThinkGearConnectorMethod, ThinkGearConnectorResult } from './connector-contracts.js';
export interface ThinkGearConnectorOptions extends ThinkGearPortOptions {
    readonly authorization: ThinkGearAuthorization;
    readonly enableRawOutput?: boolean;
    readonly format?: 'Json' | 'EventListener';
    readonly maxMessageBytes?: number;
    readonly maxInterleavedMessages?: number;
}
export interface ThinkGearConnectorConnection {
    readonly closed: boolean;
    readonly format: 'Json' | 'EventListener';
    readonly authorizationMode: 'required' | 'legacy-no-auth';
    read(): Promise<ThinkGearConnectorBatch>;
    /** One native request/reader at a time. No native request IDs exist; a timeout closes the socket rather than accepting a later ambiguous reply. Stop common consumption before calling native tools. */
    call<M extends ThinkGearConnectorMethod>(method: M, params: ThinkGearConnectorParams[M]): Promise<ThinkGearConnectorResult<M>>;
    stats(): {
        readonly frames: number;
        readonly pendingBytes: number;
        readonly framingWhitespaceBytes: number;
        readonly recordingMayContinue: boolean;
    };
    close(): Promise<ThinkGearCloseReport>;
}
/** JSON TGSP only. Host owns the selected service/headset/person binding; the protocol has no verifiable per-sample identity or source timestamp. */
export declare function connectThinkGearConnector(input: ThinkGearConnectorOptions): Promise<ThinkGearConnectorConnection>;
