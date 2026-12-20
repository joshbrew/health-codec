import {readCronometerCsv,readCronometerCsvStream,readCronometerRecipeJson,createCronometerImportClient,cronometerCells} from 'health-codec/files/cronometer';
import {readCronometerCsvInWorker,startCronometerWorker} from 'health-codec/files/cronometer-worker';
const bytes=new TextEncoder().encode('Date,Energy (kcal)\n2026-10-21,0');
for(const event of readCronometerCsv(bytes,{kind:'daily-nutrition'}))if(event.type==='row')void event.cells;
void readCronometerCsvStream((async function*(){yield bytes;})(),{kind:'notes'});
void readCronometerRecipeJson('{"name":"Synthetic","ingredients":[]}');
const client=createCronometerImportClient({source:{exportId:'local-import',ownerId:'owner',targetUserId:'participant',importedTimeMs:0},authorize:()=>{},onBatch:async batch=>{void batch.source.identityBinding;}});
void client.importCsv(bytes,{kind:'servings'});void readCronometerCsvInWorker(bytes,{kind:'biometrics',onBatch:async()=>{}});void startCronometerWorker;void cronometerCells;
// @ts-expect-error No invented remote-account collection or token/login API.
void client.poll({apiKey:'secret'});
// @ts-expect-error The export family is selected explicitly, not inferred from a filename or arbitrary string.
void readCronometerCsv(bytes,{kind:'all-cloud-data'});
