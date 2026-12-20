import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {runBrowserMediaProof} from './browser-media-proof.mjs';
await runBrowserMediaProof({title:'HONOR read layer in a module worker (synthetic credentials only)',resources:{'/honor-proof.mjs':fileURLToPath(new URL('../tests/honor-proof.mjs',import.meta.url))},proof:async()=>{const {proveHonor}=await import('/honor-proof.mjs');return {...await proveHonor(()=>import('/core/cloud/honor.js'),()=>import('/core/api/index.js')),actualModuleWorker:true};},validate:r=>{assert.equal(r.actualModuleWorker,true);assert.equal(r.signedNativeRead,true);assert.equal(r.sourceClockPreserved,true);assert.equal(r.actualAccount,false);}});
