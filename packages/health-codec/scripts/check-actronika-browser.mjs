import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {runBrowserMediaProof} from './browser-media-proof.mjs';
const result=await runBrowserMediaProof({
 title:'Actronika records,common host and finite effects',
 resources:Object.fromEntries([
  ['actronika-proof.mjs','actronika-proof.mjs'],['actronika-fixture.mjs','fixtures/actronika.mjs'],
  ['device-proof.mjs','actronika-device-proof.mjs'],['device-fixture.mjs','fixtures/actronika-device.mjs'],
  ['effects-proof.mjs','actronika-effects-proof.mjs'],['effects-fixture.mjs','fixtures/actronika-effects.mjs'],
 ].map(([url,file])=>['/'+url,fileURLToPath(new URL('../tests/'+file,import.meta.url))])),
 proof:async function(){
  const{runActronikaProof}=await import('/actronika-proof.mjs'),{runActronikaDeviceProof}=await import('/device-proof.mjs'),{runActronikaEffectsProof}=await import('/effects-proof.mjs');
  return{...await runActronikaProof({entry:'/core/local/actronika.js',catalogEntry:'/core/local/actronika-catalog.js',fixture:'/actronika-fixture.mjs'}),
   ...await runActronikaDeviceProof({entry:'/core/local/actronika.js',apiEntry:'/core/api/index.js',fixture:'/device-fixture.mjs'}),
   ...await runActronikaEffectsProof({entry:'/core/local/actronika.js',fixture:'/effects-fixture.mjs'}),moduleWorker:true};
 },
 validate:r=>{assert.equal(r.nativeDeclarations,43);assert.equal(r.commonPassiveDevice,true);assert.equal(r.finiteEffectController,true);assert.equal(r.ownedRaw,true);assert.equal(r.sdkLoaded,false);},
});
delete result.physicalNeon;
if(process.env.HEALTH_CODEC_ACTRONIKA_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_ACTRONIKA_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
