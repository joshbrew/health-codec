import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {runBrowserMediaProof} from './browser-media-proof.mjs';
const result=await runBrowserMediaProof({title:'Haply3.5 pure native protocol toolbox',resources:{'/proof.mjs':fileURLToPath(new URL('../tests/haply-proof.mjs',import.meta.url))},
 proof:async function(){const{runHaplyProof}=await import('/proof.mjs');return {...await runHaplyProof('/core/local/haply.js'),moduleWorker:true};},
 validate:r=>{assert.equal(r.httpOperationCount,50);assert.equal(r.monitoringProbeOnly,true);assert.equal(r.optionalBackendImported,false);assert.equal(r.physicalOutput,false);}});
delete result.physicalNeon;if(process.env.HEALTH_CODEC_HAPLY_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_HAPLY_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
