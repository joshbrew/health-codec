import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {runBrowserMediaProof} from './browser-media-proof.mjs';
await runBrowserMediaProof({title:'HONOR account/poll contract in a module worker (synthetic credentials)',resources:{'/honor-account-proof.mjs':fileURLToPath(new URL('../tests/honor-account-proof.mjs',import.meta.url))},proof:async()=>{const {proveHonorAccount}=await import('/honor-account-proof.mjs');return {...await proveHonorAccount(()=>import('/core/cloud/honor-account.js')),actualModuleWorker:true};},validate:r=>{assert.equal(r.cachedIntrospection,true);assert.equal(r.ownerBoundCursor,true);assert.equal(r.actualAccount,false);}});
