import type { BridgeBatch,BridgeDescriptor,BridgeRead,BrainFlowBatch,BrainFlowDescriptor,LslDescriptor } from 'health-codec/bridges';
import type { SourceIdentity } from 'health-codec';
import type { GatewayProcessing } from 'health-codec/bridges/browser';
export interface NativeOptions {
  libraryPath:string; source:SourceIdentity; batchSamples?:number; capacitySamples?:number;
  timeoutMs?:number; leaseMs?:number; processing?:GatewayProcessing;
}
export interface LslSelector {property:'uid'|'source_id'|'name'|'type';value:string}
export interface LslOptions extends NativeOptions {selector:LslSelector;resolveTimeoutMs?:number;includeXml?:boolean}
/** Native BoardController snake_case fields. Only these fields are accepted; transport/device support remains board-specific. */
export interface BrainFlowInputParams {
  readonly serial_port?:string;readonly mac_address?:string;readonly serial_number?:string;
  readonly ip_address?:string;readonly ip_address_aux?:string;readonly ip_address_anc?:string;
  readonly ip_port?:number;readonly ip_port_aux?:number;readonly ip_port_anc?:number;readonly ip_protocol?:number;
  readonly other_info?:string;readonly file?:string;readonly file_aux?:string;readonly file_anc?:string;
  /** Native connection timeout seconds, default5, maximum60. */readonly timeout?:number;
  /** Required native metadata board for playback/streaming boards. */readonly master_board?:number;
}
export interface BrainFlowOptions extends NativeOptions {
  /** Optional profile/version floor,checked before metadata/preparation. Header-audited SDK5.19..5.23 only;5.22+ uses bounded descriptions and integer session-rate readback. */readonly minimumLibraryVersion?:string;
  boardId:number; params?:BrainFlowInputParams;presets?:readonly (0|1|2)[];
  /** Explicit units/labels by preset and native row; unspecified units remain unknown. */
  channels?:Readonly<Record<number,Readonly<Record<number,{unit:string;label?:string}>>>>;
}
export interface LslOutletOptions extends NativeOptions {outlet:{name:string;type:string;sourceId:string;format:'float32'|'double64'|'int8'|'int16'|'int32'|'int64'|'string';sampleRateHz:number;channels:readonly {key:string;unit:string;label?:string}[]}}
export interface NativeSessionBase<Descriptor extends BridgeDescriptor=BridgeDescriptor> {
  readonly ready:Promise<{descriptors:Descriptor[]}>;readonly source:Readonly<SourceIdentity>;readonly closed:boolean;
  /** Stop/release the owned SDK session. forced means graceful native cleanup could not be confirmed. */
  close():Promise<{forced:boolean}>;
}
export interface NativeReadSession<Batch extends BridgeBatch=BridgeBatch,Descriptor extends BridgeDescriptor=BridgeDescriptor> extends NativeSessionBase<Descriptor> {
  read(preset?:number):Promise<Batch|null>;
  /** Pull once, sharing the cursor and filter state of read(). processed is absent when host DSP is disabled. */
  readWithRaw(preset?:number):Promise<NativeRead<Batch>|null>;
  /** Owned binary replies for one paired pull. Compact continuations need the first batch to decode. */
  readFramesWithRaw(preset?:number, options?: { compactTimestamps?: boolean }):Promise<readonly [ArrayBuffer] | readonly [ArrayBuffer, ArrayBuffer]>;
  readFrame(preset?:number):Promise<ArrayBuffer>;
}
export interface NativeRead<Batch extends BridgeBatch=BridgeBatch> extends BridgeRead<Batch> {
  /** Complete source rows and original clock before host DSP. */
  readonly raw: Batch;
  /** Host-selected and filtered rows. Shares original timestamps with raw. */
  readonly processed?: Batch;
}
export interface LslInletSession extends NativeReadSession<BridgeBatch,LslDescriptor> {
  /** Native LSL source-to-local correction evidence in seconds; original sample times remain unchanged. */
  clockCorrection():Promise<{offsetSeconds:number;remoteTimeSeconds:number;uncertaintySeconds:number;localTimeSeconds:number;sourceClockId:string;localClockId:string}>;
}
export interface LslOutletSession extends NativeSessionBase {
  clock():Promise<number>;hasConsumers():Promise<boolean>;push(batch:BridgeBatch):Promise<{samples:number}>;
}
export interface BrainFlowSession extends NativeReadSession<BrainFlowBatch,BrainFlowDescriptor> {
  /** Explicit finite nonzero software marker in the selected native preset, not a hardware trigger. */
  insertMarker(value:number,preset?:number):Promise<{inserted:true}>;
}
/** Legacy broad structural session type. Prefer the source-specific factory return type for supported methods. */
export interface NativeSession extends NativeReadSession,LslOutletSession {clockCorrection:LslInletSession['clockCorrection'];insertMarker:BrainFlowSession['insertMarker']}
export declare function createLslSession(options:LslOptions):LslInletSession;
export declare function createLslOutlet(options:LslOutletOptions):LslOutletSession;
export declare function createBrainFlowSession(options:BrainFlowOptions):BrainFlowSession;
export declare function resolveLslStreams(options:{libraryPath:string;selector?:LslSelector;resolveTimeoutMs?:number;maxResults?:number;timeoutMs?:number}):Promise<BridgeDescriptor[]>;
