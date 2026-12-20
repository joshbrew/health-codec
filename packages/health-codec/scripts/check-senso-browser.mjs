import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {writeFile} from 'node:fs/promises';
import {runBrowserMediaProof} from './browser-media-proof.mjs';
const result=await runBrowserMediaProof({title:'Senso native source protocol toolbox',resources:{'/proof.mjs':fileURLToPath(new URL('../tests/senso-proof.mjs',import.meta.url))},proof:async function(){const{runSensoProof}=await import('/proof.mjs');return{...await runSensoProof({entry:'/core/local/senso.js',wireEntry:'/core/rpc/wire.js'}),moduleWorker:true};},validate:r=>{assert.equal(r.sourceEffectIds,34);assert.equal(r.sourceClockString,true);assert.equal(r.sdkLoaded,false);}});
delete result.physicalNeon;if(process.env.HEALTH_CODEC_SENSO_BROWSER_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_SENSO_BROWSER_EVIDENCE,JSON.stringify(result,null,2)+'\n');
