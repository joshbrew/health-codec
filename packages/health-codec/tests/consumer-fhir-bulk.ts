import {createFhirBulkClient,readFhirNdjson,type FhirBulkManifest,type FhirBulkComplete,type FhirBulkFile} from 'health-codec/clinical/bulk';
import type {Observation,OperationOutcome,Bundle} from 'health-codec/clinical/fhir';
const client=createFhirBulkClient({baseUrl:'https://clinic.example/FHIR/R4',getAccessToken:async()=> 'host-token',profile:'epic-group',allowedStatusBases:['https://clinic.example/FHIR/BulkRequest/']});
const job=await client.start({target:{kind:'group',id:'approved-group'},types:['Observation','Patient']});const result=await job.wait();const manifest:FhirBulkManifest=result.raw;void manifest;
for(const file of result.files.output)if(file.type==='Observation')for await(const row of job.read(file)){const observation:Observation=row.data;const amount:number|undefined=observation.valueQuantity?.value;const text:string=row.rawText;const bytes:Uint8Array=row.rawBytes;void amount;void text;void bytes;}
for(const file of result.files.error)for await(const row of job.read(file)){const outcome:OperationOutcome=row.data;void outcome.issue;}
for(const file of result.files.deleted)for await(const row of job.read(file)){const deleted:Bundle=row.data;void deleted.entry;}
declare const raw:AsyncIterable<Uint8Array>;for await(const row of readFhirNdjson(raw,{resourceType:'Observation'})){const o:Observation=row.data;void o;}
const pending=await job.status();if(pending.status==='complete'){const complete:FhirBulkComplete=pending;void complete.files;}else{const delay:number|null=pending.retryAfterMs;void delay;}
// @ts-expect-error Explicit target is required, no default system export.
client.start({types:['Patient']});
// @ts-expect-error Exact R4 resource names.
client.start({target:{kind:'system'},types:['Observations']});
// @ts-expect-error The concrete Epic profile exposes Group kickoff only.
client.start({target:{kind:'system'},types:['Patient']});
// @ts-expect-error Epic does not expose generic _since export.
client.start({target:{kind:'group',id:'g'},since:'2026-01-01T00:00:00Z'});
declare const file:FhirBulkFile<'Observation'>;
// @ts-expect-error The file type cannot be overridden by parser options.
job.read(file,{resourceType:'Patient'});
// @ts-expect-error Native row type cannot be substituted for its declared file type.
const bad:FhirBulkFile<'Observation'>={type:'Patient',category:'output',url:'x',count:1,native:{type:'Observation',url:'x'}};
void bad;job.close();client.close();
