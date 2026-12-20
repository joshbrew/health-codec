import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {runBrowserMediaProof} from './browser-media-proof.mjs';
const result=await runBrowserMediaProof({title:'OpenHaptics SDK-free native-contract toolbox',resources:{'/proof.mjs':fileURLToPath(new URL('../tests/openhaptics-proof.mjs',import.meta.url))},proof:async function(){const {runOpenHapticsProof}=await import('/proof.mjs');return {...await runOpenHapticsProof('/core/local/openhaptics.js'),moduleWorker:true};},validate:r=>{assert.equal(r.profiles,2);assert.equal(r.nativeFunctionsPerProfile,122);assert.equal(r.selectedParameters,49);assert.equal(r.losslessLinuxLong,true);assert.equal(r.vendorSdkLoaded,false);}});
delete result.physicalNeon;if(process.env.HEALTH_CODEC_OPENHAPTICS_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_OPENHAPTICS_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
