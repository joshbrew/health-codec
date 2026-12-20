import assert from'node:assert/strict';
import{fileURLToPath}from'node:url';
import{runBrowserMediaProof}from'./browser-media-proof.mjs';
await runBrowserMediaProof({title:'Samsung live bridge synthetic native pages in a module worker',resources:{'/wear-live-proof.mjs':fileURLToPath(new URL('../tests/wear-live-proof.mjs',import.meta.url)),'/wear-samsung-native.json':fileURLToPath(new URL('../tests/fixtures/wear-samsung-native.json',import.meta.url))},proof:async()=>{
 const{proveWearLive}=await import('/wear-live-proof.mjs');const fixture=await(await fetch('/wear-samsung-native.json')).json();
 return {...await proveWearLive(()=>import('/core/local/wear/index.js'),()=>import('/core/api/index.js'),()=>import('/core/api/local-sources.js'),fixture),actualModuleWorker:true};
},validate:r=>{assert.equal(r.syntheticNativeProfiles,4);assert.equal(r.exactBigintClocks,true);assert.equal(r.cleanClose,true);assert.equal(r.actualModuleWorker,true);}});
