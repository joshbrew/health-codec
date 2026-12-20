import { readFile } from 'node:fs/promises';
import { fitCrc, readFit } from '../dist/files/fit.js';
// Synthetic record20: HR field3, raw count140. No hardware/account data.
const data=[64,0,0,20,0,1,3,1,2,0,140], h=[14,32,40,85,data.length,0,0,0,46,70,73,84];
const u16=n=>[n&255,n>>>8];h.push(...u16(fitCrc(Uint8Array.from(h))));
const body=Uint8Array.from([...h,...data]);
const bytes=process.argv[2]?await readFile(process.argv[2]):Uint8Array.from([...body,...u16(fitCrc(body))]);
let records=0,fields=0;
for(const e of readFit(bytes))if(e.kind==='message'){records++;fields+=e.fields.length;}
console.log({source:process.argv[2]?'host-provided local file':'synthetic fixture',bytes:bytes.length,records,fields});
