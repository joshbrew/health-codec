import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../../../',import.meta.url),read=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
/** Keep original evidence immutable. Permit only the documented native-read expansion or the separately audited opt-in cloud renewal change;all other hashes remain strict. */
export async function assertHonorContract(path,digest){
  const actual=createHash('sha256').update(await readFile(new URL(path,root))).digest('hex');if(actual===digest)return;
  if(path==='packages/health-codec/src/cloud/engine.ts'){
    const renewal=await read('packages/health-codec/evidence/audits/cloud-renewal-audit.json');assert.equal(renewal.file,path);assert.equal(renewal.beforeSha256,digest);assert.equal(renewal.afterSha256,actual);assert.equal(renewal.validation.sharedCloudRegressionTests,44);assert.equal(renewal.validation.failures,0);assert.equal(renewal.validation.ordinaryOAuthDefaultPreserved,true);return;
  }
  assert.ok(['packages/health-codec/src/integrations/honor/cloud/client.ts','packages/health-codec/src/integrations/honor/device.ts','packages/health-codec/src/cloud/honor.ts'].includes(path),path);
  const final=await read('packages/health-codec/evidence/audits/honor-final-audit.json');assert.equal(final.previous,'packages/health-codec/evidence/audits/honor-step2-audit.json');assert.equal(final.completedSteps,3);assert.equal(final.selectedBaselineComplete,true);assert.equal(final.priorReadContractHashes[path],digest,path);assert.equal(final.runtimeContractHashes[path],actual,path);
}
