import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { readFit } from '../dist/files/fit.js';
if(!process.argv[2])throw new Error('Provide the local official Activity.fit path; this script never downloads samples.');
const bytes=await readFile(process.argv[2]);
assert.equal(createHash('sha256').update(bytes).digest('hex'),'949a238e1bb75c3684479785f76fa9a16888bb394518844248f488171d591387');
let records=0,fields=0,developerFields=0,activityRecords=0;
for(const e of readFit(bytes))if(e.kind==='message'){records++;fields+=e.fields.length;developerFields+=e.developerFields.length;if(e.globalMessage===20)activityRecords++;}
assert.deepEqual({records,fields,developerFields,activityRecords},{records:3611,fields:32461,developerFields:3602,activityRecords:3601});
console.log({bytes:bytes.length,records,fields,developerFields,activityRecords,crc:'valid',vendorSdkExecuted:false});
