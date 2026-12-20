import { readFit, fitCrc, type FitEvent, type FitReadOptions } from 'health-codec/files/fit';
import { readFitInWorker, type FitWorkerOptions } from 'health-codec/files/fit/worker';
export function consumer(bytes: Uint8Array, options: FitReadOptions) {
  const events: IterableIterator<FitEvent> = readFit(bytes,options);
  for (const event of events) if(event.kind==='message') for(const field of event.fields) console.log(field.value,field.raw);
  const workerOptions: FitWorkerOptions = { ...options, onBatch: batch => { console.log(batch.length); } };
  return { crc: fitCrc(bytes), job: readFitInWorker(bytes,workerOptions) };
}
