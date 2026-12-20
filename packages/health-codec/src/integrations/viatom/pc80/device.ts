import { createSource } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import type { HealthEventBatch } from "../../../api/types.js";
import { ViatomError } from "../types.js";
import { viatomBound, viatomBytes } from "../codec.js";
import { createViatomPc80 } from "./native.js";
import type { ViatomPc80NativeOptions, ViatomPc80NativeTools, ViatomPc80NativeFeed, ViatomPc80NativeMetadata } from "./native-types.js";
import { viatomLinkOwners as owners } from "../ownership.js";
import { createViatomPc80Decoder, decodeViatomPc80Packet } from "./codec.js";
import type { ViatomPc80FeedOptions, ViatomPc80Feed, ViatomPc80Reading, ViatomPc80Wave,
  ViatomPc80Frame, ViatomPc80Packet, ViatomPc80DecodeOptions } from "./types.js";
export type ViatomPc80DeviceNativeOptions = Omit<ViatomPc80NativeOptions,"signal"> &
  Pick<ViatomPc80FeedOptions,"calibration"|"maxChunkBytes"|"maxChunksPerRead"> & {readonly open?:never};
export type ViatomPc80DeviceOptions = ViatomPc80FeedOptions | ViatomPc80DeviceNativeOptions;
export interface ViatomPc80Metadata {
  readonly profile: "pc80b-150hz-v1";
  readonly deviceId: string;
  readonly info: Extract<ViatomPc80Packet, { kind: "info" }> | null;
  readonly transfer: Extract<ViatomPc80Packet, { kind: "transfer" }> | null;
  readonly transferMode: NonNullable<ViatomPc80DecodeOptions["transferMode"]>;
  readonly sampleRateHz: null;
  readonly documentedNominalRateHz: 150;
  readonly nativeAckOwner: "host-provider" | "health-codec";
  readonly nativeSession: ViatomPc80NativeMetadata | null;
}
type Metadata<O> = ViatomPc80Metadata & (O extends ViatomPc80DeviceNativeOptions
  ? {readonly nativeAckOwner:"health-codec";readonly nativeSession:ViatomPc80NativeMetadata}
  : {readonly nativeAckOwner:"host-provider";readonly nativeSession:null});
type Reading = ViatomPc80Reading | { readonly kind: "pc80-profile"; readonly metadata: ViatomPc80Metadata };
interface ViatomPc80ConnectionBase<O> {
  readonly closed: boolean;
  metadata(): Metadata<O>;
  read(): Promise<ViatomPc80Reading | null>;
  stats(): { readonly readings: number; readonly pendingFrames: number; readonly pendingBytes: number;
    readonly discardedFrames: number; readonly discardedPartialBytes: number };
  close(): Promise<{ readonly forced: boolean }>;
}
export type ViatomPc80Connection<O extends ViatomPc80DeviceOptions = ViatomPc80FeedOptions> =
  ViatomPc80ConnectionBase<O> & (O extends ViatomPc80DeviceNativeOptions ? ViatomPc80NativeTools : Record<never,never>);
type Mapping = { readonly ecg?: true; readonly heartRate?: true; readonly events?: true; readonly profile?: true };
type Keys<M> = { [K in keyof M]-?: undefined extends M[K] ? never : K }[keyof M];
type Data<K,O> = K extends "ecg" ? ViatomPc80Wave : K extends "profile" ? Metadata<O> :
  K extends "events" ? HealthEventBatch<ViatomPc80Reading> : {
    readonly values: Uint8Array; readonly invalid: Uint8Array; readonly unit: "bpm"; readonly clockBasis: "host-receipt";
  };
type Routes<M,O extends ViatomPc80DeviceOptions> = { readonly [K in Keys<M>]: PullRoute<ViatomPc80Connection<O>, Reading> & {
  select(r: Reading): Data<K,O> | undefined;
} };
/** Canonical PC80 factory for authorized host feeds or explicit native continuous/opt-in fixed SCP sessions.
 * Native mode owns pinned INFO/serial verification and ACKs;host-feed mode retains its provider's own workflow.
 */
export function viatomPc80Device<const M extends Mapping,const O extends ViatomPc80DeviceOptions>(mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: O) {
  const nativeInput=input?.session==="native";
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(([k,v]) => !["ecg","heartRate","events","profile"].includes(k) || v !== true) ||
    !input || input.profile !== "pc80b-150hz-v1" || (!nativeInput&&typeof input.open !== "function") ||
    (input.session!==undefined&&!nativeInput)||typeof input.expectedDeviceId !== "string" || !input.expectedDeviceId || input.expectedDeviceId.length > 256)
    throw new ViatomError("input");
  const o = { ...input, source: createSource({ ...input.source, deviceId: input.expectedDeviceId }),
      ...(nativeInput?{expectedInfoBytes:viatomBytes(input.expectedInfoBytes,6,8),expectedSerialBytes:viatomBytes(input.expectedSerialBytes,12,12),recording:input.recording?{...input.recording}:undefined}:{}) },
    maxChunk = viatomBound(o.maxChunkBytes ?? 16384, 1, 16384), maxChunks = viatomBound(o.maxChunksPerRead ?? 64, 1, 1024),
    initialMode = ("initialTransferMode" in o?o.initialTransferMode:undefined) ?? "unknown", calibration = o.calibration ?? "native-counts",
    closeTimeout = viatomBound(o.closeTimeoutMs ?? 2000, 1, 30000);
  if (!["unknown","continuous","recording"].includes(initialMode) || !["native-counts","documented-centered-1/330"].includes(calibration)) throw new ViatomError("input");
  const routes = Object.fromEntries(Object.keys(mapping).map(k => [k, {
    read: async (c: ViatomPc80Connection<O>): Promise<Reading | null> => k === "profile" ? { kind:"pc80-profile",metadata:c.metadata() } : c.read(),
    select: (r: Reading): unknown => {
      if ("kind" in r) return k === "profile" ? r.metadata : undefined;
      const p = r.packet;
      if (k === "ecg") return p.kind === "continuous" || p.kind === "fast" ? p.wave ?? undefined : undefined;
      if (k === "heartRate") return p.kind === "continuous" || p.kind === "fast" ? {
        values:Uint8Array.of(p.heartRate),invalid:Uint8Array.of(p.heartRate === 0 ? 1 : 0),unit:"bpm",clockBasis:"host-receipt",
      } : undefined;
      if (k === "events") return { data:{events:[{clock:r.clock,code:{system:"viatom/pc80b-command",value:r.frame.command},channel:p.kind}]},raw:[r],done:p.kind === "continuous-end" };
      return;
    },
  }])) as Routes<M,O>;
  return pullDevice<Record<string,never>,ViatomPc80Connection<O>,Reading,Routes<M,O>>({
    id:"viatom:pc80b-150hz-v1",transport:o.source.transport,routes,
    connect: async (_input, signal) => {
      let native:ViatomPc80NativeFeed|undefined;
      let feed:ViatomPc80Feed;
      if(nativeInput){
        native=createViatomPc80({...o,signal} as ViatomPc80NativeOptions);feed=native;
        try{await native.ready;}catch(e){await native.close();throw e;}
      }else feed=await (o as ViatomPc80FeedOptions).open(signal);
      if (!feed || typeof feed !== "object" || typeof feed.read !== "function" || typeof feed.close !== "function" || typeof feed.closed !== "boolean") throw new ViatomError("input");
      if (owners.has(feed)) throw new ViatomError("ownership");
      if (feed.closed || feed.id !== o.expectedDeviceId) throw new ViatomError("ownership");
      owners.add(feed);
      const decoder = createViatomPc80Decoder({maxChunkBytes:maxChunk});
      let closing: Promise<{forced:boolean}> | undefined, closed = false, busy = false, index = 0,
        mode: ViatomPc80Metadata["transferMode"] = initialMode,
        info: ViatomPc80Metadata["info"] = null, transfer: ViatomPc80Metadata["transfer"] = null,
        discardedFrames = 0, discardedPartialBytes = 0;
      const queue: { frame: ViatomPc80Frame; time: number }[] = [];
      const pending = new Set<Promise<unknown>>();
      const check = () => { if (closed || feed.closed || signal.aborted) throw new ViatomError(signal.aborted ? "aborted" : "closed"); };
      const close = () => {
        if (closing) return closing; closed = true;
        discardedFrames += queue.length; discardedPartialBytes = decoder.stats().pendingBytes; queue.length = 0;
        signal.removeEventListener("abort", abort);
        closing = new Promise(resolve => {
          let done = false;
          const finish = (forced: boolean) => { if (done) return;done=true;clearTimeout(timer);resolve({forced}); },
            timer = setTimeout(() => finish(true), closeTimeout);
          void Promise.resolve().then(async () => {
            const receipt = await feed.close();
            if (!receipt || receipt.forced !== false || !feed.closed) {finish(true);return;}
            await Promise.allSettled([...pending]);
            if (!done) owners.delete(feed);
            finish(false);
          }).catch(() => finish(true));
        });
        return closing;
      };
      const abort = () => { void close().catch(() => {}); };
      signal.addEventListener("abort", abort, {once:true});
      if (signal.aborted) { await close(); throw new ViatomError("aborted"); }
      return {
        get closed(){return closed || feed.closed;},
        metadata(){check();const n=native?.nativeMetadata()??null;
          return structuredClone({profile:o.profile,deviceId:o.expectedDeviceId,info:n?.info??info,transfer:n?.transfer??transfer,transferMode:n?.transferMode??mode,sampleRateHz:null,documentedNominalRateHz:150,nativeAckOwner:n?"health-codec":"host-provider",nativeSession:n}) as Metadata<O>;},
        stats(){return {readings:index,pendingFrames:queue.length,pendingBytes:decoder.stats().pendingBytes,discardedFrames,discardedPartialBytes};},
        async read(){
          check();if(busy)throw new ViatomError("busy");busy=true;
          try{
            let chunks=0;
            while(!queue.length){
              if(++chunks>maxChunks)throw new ViatomError("capacity");
              const reading=Promise.resolve().then(()=>feed.read(signal));pending.add(reading);
              let chunk:Awaited<ReturnType<ViatomPc80Feed["read"]>>;
              try{chunk=await reading;}finally{pending.delete(reading);}check();
              if(chunk===null)return null;
              if(!chunk||!Number.isFinite(chunk.receivedTimeMs)||chunk.receivedTimeMs<0)throw new ViatomError("format");
              for(const frame of decoder.push(chunk.bytes))queue.push({frame,time:chunk.receivedTimeMs});
            }
            const next=queue.shift()!,packet=decodeViatomPc80Packet(next.frame,{transferMode:mode,calibration});
            if(packet.kind==="transfer"){transfer=structuredClone(packet);mode=packet.transferMode;}
            if(packet.kind==="info")info=structuredClone(packet);
            return {source:o.source,index:index++,frame:next.frame,packet,clock:{kind:"utc-ms",timeMs:next.time},clockBasis:"host-receipt"};
          }catch(e){void close().catch(()=>{});throw e instanceof ViatomError?e:new ViatomError("transport");}
          finally{busy=false;}
        },
        close,
        ...(native?{getInfo:()=>native!.getInfo(),sendHeartbeat:()=>native!.sendHeartbeat(),syncTime:(calendar:Parameters<ViatomPc80NativeTools["syncTime"]>[0])=>native!.syncTime(calendar),readRecording:(options?:Parameters<ViatomPc80NativeTools["readRecording"]>[0])=>native!.readRecording(options),nativeMetadata:()=>native!.nativeMetadata(),nativeStats:()=>native!.nativeStats()}:{}),
      } as ViatomPc80Connection<O>;
    },
    isDone:r=>"packet" in r && r.packet.kind === "continuous-end",
  });
}
