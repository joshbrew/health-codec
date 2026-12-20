import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {runBrowserMediaProof} from './browser-media-proof.mjs';
const result=await runBrowserMediaProof({title:'Teslasuit copied records and selected passive host',resources:Object.fromEntries([['proof.mjs','teslasuit-proof.mjs'],['device-proof.mjs','teslasuit-device-proof.mjs'],['fixtures/teslasuit.mjs','fixtures/teslasuit.mjs'],['fixtures/teslasuit-device.mjs','fixtures/teslasuit-device.mjs']].map(([url,file])=>['/'+url,fileURLToPath(new URL('../tests/'+file,import.meta.url))])),proof:async function(){
 const{runTeslasuitProof}=await import('/proof.mjs'),{runTeslasuitDeviceProof}=await import('/device-proof.mjs');
 return{...await runTeslasuitProof({entry:'/core/local/teslasuit.js',catalogEntry:'/core/local/teslasuit-catalog.js',fixture:'/fixtures/teslasuit.mjs'}),...await runTeslasuitDeviceProof({entry:'/core/local/teslasuit.js',apiEntry:'/core/api/index.js',fixture:'/fixtures/teslasuit-device.mjs'}),moduleWorker:true};
},validate:r=>{assert.equal(r.nativeDeclarations,138);assert.equal(r.commonSelectedHost,true);assert.equal(r.exactUint64,true);assert.equal(r.sdkLoaded,false);}});
delete result.physicalNeon;
if(process.env.HEALTH_CODEC_TESLASUIT_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_TESLASUIT_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
