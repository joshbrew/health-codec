import { type SourceIdentity } from "../../core/index.js";
import { type ReadOnlyBytePort, type ByteSessionCloseReport } from "../../local/byte-session.js";
import { type OpenLifuQueryName, type OpenLifuQueryArgs, type OpenLifuQueryObservation } from "./queries.js";
import { OpenLifuError as E, type OpenLifuComponent, type OpenLifuObservation, type OpenLifuPacket } from "./types.js";
/** Structural port:Web Serial adapter,Node serial,TCP gateway or another explicitly authorized host transport. */
export interface OpenLifuPort extends ReadOnlyBytePort {
    write(bytes: Uint8Array): Promise<void>;
}
export interface OpenLifuReading<C extends OpenLifuComponent = OpenLifuComponent> {
    readonly component: C;
    readonly source: Readonly<SourceIdentity>;
    readonly observation: OpenLifuObservation<C>;
    /** Host time of the chunk completing this packet;not acquisition time. */ readonly receivedTimeMs: number;
    /** Host-delivered packet index,including unmatched packets;not a native clock. */ readonly receivedPacketIndex: number;
}
export interface OpenLifuReply<C extends OpenLifuComponent, K extends OpenLifuQueryName<C>> extends Omit<OpenLifuReading<C>, "observation"> {
    readonly observation: OpenLifuQueryObservation<C, K>;
    /** Owned exact read request. Selector/address and ID remain alongside the response. */ readonly request: OpenLifuPacket;
}
/** A checked reply that rejected or contradicted a read query;native response/request remain available. */
export declare class OpenLifuQueryError<C extends OpenLifuComponent = OpenLifuComponent> extends E {
    readonly request: OpenLifuPacket;
    readonly response: OpenLifuReading<C>;
    constructor(code: "device" | "response" | "correlation", request: OpenLifuPacket, response: OpenLifuReading<C>);
}
export interface OpenLifuOptions<C extends OpenLifuComponent, P extends OpenLifuPort = OpenLifuPort> {
    readonly component: C;
    /** Host routing/ownership attribution,not a patient association inferred from hardware. */ readonly source: SourceIdentity;
    readonly openPort: (signal: AbortSignal) => P | Promise<P>;
    readonly signal?: AbortSignal;
    /** Whole setup/read/query budget,including writes and observers. Default15s,max300s. */ readonly timeoutMs?: number;
    /** Default2s,max30s. Unconfirmed native cleanup remains leased/quarantined. */ readonly closeTimeoutMs?: number;
    /** Default65536,max1MiB. No background reads or packet history. */ readonly maxChunkBytes?: number;
    /** Default4096;may narrow the selected SDK limit. */ readonly maxPayloadBytes?: number;
    /** First read ID,default1;wraps65534→1 like the selected SDK. No retries or parallel ID queue. */ readonly initialPacketId?: number;
    /** Default64,max4096 unmatched/ACK packets per query. Limits hot unsolicited sources. */ readonly maxUnmatchedPackets?: number;
    /** Awaited for every pulled packet. Returning pauses native consumption. Runs only during read/query.
     * Reentrant operations reject busy. Throw/abort/deadline closes the owned session. */
    readonly onPacket?: (reading: OpenLifuReading<C>, context: Readonly<{
        disposition: "passive" | "response" | "unmatched";
        request?: OpenLifuPacket;
    }>) => void | Promise<void>;
}
export interface OpenLifuConnection<C extends OpenLifuComponent, P extends OpenLifuPort = OpenLifuPort> {
    readonly component: C;
    readonly source: Readonly<SourceIdentity>;
    readonly closed: boolean;
    readonly api: {
        /** Original concrete port,including host-specific native tools. Direct calls must not race this session. */ port(): P;
        readonly lastCloseResult: ByteSessionCloseReport | undefined;
    };
    /** Passive packet demand;does not send any request. Exclusive with query(). */ read(): Promise<OpenLifuReading<C>>;
    /** One native read request;ID+command checked. No retries,fallbacks or automatic acquisition/control writes.
     * ACKs alone do not satisfy a data query. A device ERROR/NAK throws OpenLifuQueryError with native bytes. */
    query<K extends OpenLifuQueryName<C>>(name: K, ...args: OpenLifuQueryArgs<C, K>): Promise<OpenLifuReply<C, K>>;
    stats(): Readonly<{
        packets: number;
        wireBytes: number;
        pendingBytes: number;
        partialBytes: number;
        capacityBytes: number;
        closed: boolean;
        queries: number;
        unmatchedPackets: number;
    }>;
    /** Releases host port/scratch;does not stop native transmission/acoustic activity. */ close(): Promise<ByteSessionCloseReport>;
}
/** Open one explicitly selected component/port. No chooser,identity guess,ping,startup query,background polling or SDK.
 * All read requests are empty-payload and whitelisted by packet type+opcode;setup itself sends no bytes. */
export declare function connectOpenLifu<C extends OpenLifuComponent, P extends OpenLifuPort = OpenLifuPort>(input: OpenLifuOptions<C, P>): Promise<OpenLifuConnection<C, P>>;
