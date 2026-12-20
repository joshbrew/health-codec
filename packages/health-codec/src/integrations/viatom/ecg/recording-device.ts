import { createSource, type SourceIdentity } from "../../../core/index.js";
import { pullDevice, type PullRoute } from "../../../api/pull.js";
import { ViatomError } from "../types.js";
import { viatomBound } from "../codec.js";
import { openViatomEcgRecording } from "./recording.js";
import type { ViatomEcgWave } from "./types.js";
import type { ViatomEcgRecordOptions, ViatomEcgRecordFamily, ViatomEcgRecording,
  ViatomEcgRecordHeader, ViatomEcgRecordBlock } from "./recording.js";
export interface ViatomEcgRecordingOptions<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily>
  extends ViatomEcgRecordOptions<F> {
  readonly source: SourceIdentity;
  /** App-owned file acquisition/download;this factory never scans radios or reads filesystem paths implicitly. */
  readonly open: (signal: AbortSignal) => Uint8Array | Promise<Uint8Array>;
  /** Default256,max65536 output samples per demand pull. */
  readonly batchSamples?: number;
}
export type ViatomEcgRecordedReading<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily> =
  | { readonly kind: "ecg-recording"; readonly source: SourceIdentity;
      readonly metadata: ViatomEcgRecordHeader<F>; readonly block: ViatomEcgRecordBlock<F> }
  | { readonly kind: "ecg-recording-profile"; readonly source: SourceIdentity;
      readonly metadata: ViatomEcgRecordHeader<F> };
export interface ViatomEcgRecordConnection<F extends ViatomEcgRecordFamily = ViatomEcgRecordFamily>
  extends ViatomEcgRecording<F> {
  read(): Promise<ViatomEcgRecordedReading<F>>;
}
type Mapping = { readonly ecg?: true; readonly profile?: true };
type Keys<M> = { [K in keyof M]-?: undefined extends M[K] ? never : K }[keyof M];
type Routes<M, F extends ViatomEcgRecordFamily> = {
  readonly [K in Keys<M>]: PullRoute<ViatomEcgRecordConnection<F>, ViatomEcgRecordedReading<F>> & {
    select(r: ViatomEcgRecordedReading<F>): (K extends "ecg" ? ViatomEcgWave : ViatomEcgRecordHeader<F>) | undefined;
  };
};
/** Familiar finite ECG/profile getters and streams with exact family hints and one exclusive cursor.
 * Does not infer heart-rate/diagnosis or UTC time from a file name;native tools remain in .api.connection().
 */
export function viatomEcgRecordingDevice<const M extends Mapping, const F extends ViatomEcgRecordFamily>(
  mapping: M & Record<Exclude<keyof M, keyof Mapping>, never>, input: ViatomEcgRecordingOptions<F>,
) {
  if (!mapping || !Object.keys(mapping).length || Object.entries(mapping).some(([k,v]) => !["ecg","profile"].includes(k) || v !== true) || !input || typeof input.open !== "function")
    throw new ViatomError("input");
  const o = { ...input, source: createSource(input.source) },
    batch = viatomBound(o.batchSamples ?? 256, 1, 65536);
  const routes = Object.fromEntries(Object.keys(mapping).map(k => [k, {
    read: async (c: ViatomEcgRecordConnection<F>): Promise<ViatomEcgRecordedReading<F>> =>
      k === "profile" ? { kind:"ecg-recording-profile", source:o.source, metadata:c.metadata() } : c.read(),
    select: (r: ViatomEcgRecordedReading<F>) => k === "profile" ? r.metadata : r.kind === "ecg-recording" && r.block.count ? r.block.wave : undefined,
  }])) as Routes<M,F>;
  return pullDevice<Record<string,never>,ViatomEcgRecordConnection<F>,ViatomEcgRecordedReading<F>,Routes<M,F>>({
    id:`viatom:ecg-recording:${o.family}`, transport:o.source.transport, routes,
    connect:async (_input,signal) => {
      const bytes = await o.open(signal);
      if(signal.aborted)throw new ViatomError("aborted");
      const reader = openViatomEcgRecording(bytes,o);
      return {
        get closed(){return reader.closed;}, metadata:()=>reader.metadata(), bytes:()=>reader.bytes(),
        readBlock:(count?:number)=>reader.readBlock(count), close:()=>reader.close(),
        read:async()=>({kind:"ecg-recording",source:o.source,metadata:reader.metadata(),block:reader.readBlock(batch)}),
      };
    },
    isDone:r=>r.kind === "ecg-recording" && r.block.done,
  });
}
