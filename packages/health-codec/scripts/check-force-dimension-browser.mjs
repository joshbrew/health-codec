import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {runBrowserMediaProof} from './browser-media-proof.mjs';
const result=await runBrowserMediaProof({title:'Force Dimension SDK-free contract toolbox',resources:{'/proof.mjs':fileURLToPath(new URL('../tests/force-dimension-proof.mjs',import.meta.url))},proof:async function(){const {runForceDimensionProof}=await import('/proof.mjs');return {...await runForceDimensionProof('/core/local/force-dimension.js'),moduleWorker:true};},validate:r=>{assert.equal(r.nativeFunctions,233);assert.equal(r.selectedReadContracts,23);assert.equal(r.cachedReadMarked,true);assert.equal(r.vendorSdkLoaded,false);assert.equal(r.outputDispatched,false);}});
delete result.physicalNeon;if(process.env.HEALTH_CODEC_FORCE_DIMENSION_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_FORCE_DIMENSION_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
