import assert from'node:assert/strict';
import{fileURLToPath}from'node:url';
import{runBrowserMediaProof}from'./browser-media-proof.mjs';
await runBrowserMediaProof({title:'OPPO observed Android and Apple history',resources:{'/oppo-proof.mjs':fileURLToPath(new URL('../tests/oppo-proof.mjs',import.meta.url))},proof:async()=>{const{proveOppo}=await import('/oppo-proof.mjs');return{...await proveOppo(()=>import('/core/local/oppo.js'),()=>import('/core/api/index.js')),actualModuleWorker:true};},validate:r=>{assert.equal(r.actualModuleWorker,true);assert.equal(r.bothNativeProviders,true);assert.equal(r.noInferredCalorieWrite,true);assert.equal(r.physicalOppo,false);}});
