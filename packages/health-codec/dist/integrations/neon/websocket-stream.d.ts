import { type NeonConnectedSensor, type NeonStreamPort } from "./models.js";
import { type NeonRtspInterleavedOptions } from "./rtsp-interleaved.js";
/** Standard browser/Node WebSocket surface. Factory must return a fresh connecting socket,never a shared/open one. */
export interface NeonStreamSocket {
    readonly readyState: number;
    readonly url: string;
    readonly protocol: string;
    readonly bufferedAmount: number;
    binaryType: string;
    send(bytes: Uint8Array<ArrayBuffer>): void;
    close(code?: number, reason?: string): void;
    addEventListener(type: string, listener: EventListener): void;
    removeEventListener(type: string, listener: EventListener): void;
}
export interface NeonWebSocketStreamOptions extends NeonRtspInterleavedOptions {
    /** Exact selected sensor hostname/IP pin. Browser code never resolves a DNS alias to an advertised IP. */ readonly host: string;
    /** Defaultfalse,matching the public monitor. Explicit TLS has no plaintext fallback. A wss sensor requires true. */ readonly secure?: boolean;
    readonly socketFactory?: (url: string, protocol: "binary") => NeonStreamSocket;
    readonly payloadType?: number;
    /** Whole startup and each internal RTSP operation,default10s,max120s. */ readonly timeoutMs?: number;
    /** Total TEARDOWN plus native socket-close budget,default2s,max30s. */ readonly closeTimeoutMs?: number;
    /** Whole incomplete-record age,default10s,max120s;fragments never renew it. */ readonly partialTimeoutMs?: number;
    /** Default128,max4096 retained media packets. */ readonly maxQueuedPackets?: number;
    /** Default1MiB,max64MiB packet retention,including128bytes allowance plus4framing bytes per packet. */ readonly maxQueuedBytes?: number;
    /** Default64KiB,max1MiB socket bufferedAmount plus a new outgoing request. */ readonly maxSendBytes?: number;
    /** Defaulttrue. OPTIONS at half the negotiated session timeout,capped30s;no overlapping requests/retry. */ readonly keepAlive?: boolean;
}
export interface NeonWebSocketStreamPort extends NeonStreamPort {
    stats(): {
        readonly queuedPackets: number;
        readonly queuedBytes: number;
        readonly bufferedInputBytes: number;
        readonly completedRecords: number;
        readonly requests: number;
        readonly stopping: boolean;
    };
}
/** Browser-native/Node-host WebSocket→RTSP1/interleaved RTP source for the existing Neon common handle.
 * Explicit selected host and WEBSOCKET sensor;no discovery,Axis token fallback,auto reconnect,SDK or decoder install.
 * Construct in an acquisition/module worker. Incoming WebSocket arrival cannot be paused:bounded overflow fails visibly.
 */
export declare function createNeonWebSocketStreamFactory(input: NeonWebSocketStreamOptions): (selected: NeonConnectedSensor, signal: AbortSignal) => Promise<NeonWebSocketStreamPort>;
