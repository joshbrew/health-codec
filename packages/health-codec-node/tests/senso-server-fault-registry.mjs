// Test-only fixed-worker replacement. Production registry exposes no module/path hook.
import threads from'node:worker_threads';import{syncBuiltinESMExports}from'node:module';
const url=new URL(import.meta.url),mode=url.searchParams.get('mode'),original=threads.Worker;
threads.Worker=class extends original{constructor(url,options){super(String(url).endsWith('/integrations/senso/worker.mjs')?new URL('./senso-server-fault-worker.mjs',import.meta.url):url,{...options,workerData:{...options.workerData,faultMode:mode}});}};syncBuiltinESMExports();
const base=await import(url.searchParams.get('base'));export const createDevices=base.createDevices;
