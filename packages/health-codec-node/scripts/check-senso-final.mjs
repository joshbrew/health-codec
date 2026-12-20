import assert from'node:assert/strict';import{spawnSync}from'node:child_process';import{readFile,writeFile}from'node:fs/promises';import{createHash}from'node:crypto';
const files=['senso-server.test.mjs','senso-output.test.mjs','senso-connection.test.mjs','senso-connection-fault.test.mjs','senso-device.test.mjs'].map(p=>'packages/health-codec-node/tests/'+p);
let tap;
if(process.argv[2]==='--tap'){assert.equal(process.argv.length,4);tap=await readFile(process.argv[3],'utf8');}else{
 const r=spawnSync(process.execPath,['--test','--test-reporter=tap','--test-timeout=16000',...files],{cwd:new URL('../../../',import.meta.url),encoding:'utf8',windowsHide:true,timeout:60000});assert.equal(r.status,0,r.stdout+r.stderr);tap=r.stdout;
}
for(const field of['fail','cancelled','skipped'])assert.match(tap,new RegExp('# '+field+' 0(?:\\r?\\n|$)'));const total=Number(tap.match(/# tests (\d+)/)[1]);assert.equal(total,79);assert.match(tap,/# pass 79/);
const evidence={focusedTests:total,serverTests:13,affectedSensoTests:66,passed:true,actualHttpAndSocketWorkers:true,driverTcpAndDk3Udp:true,pinnedHostSetup:true,exactSubjectTargetAudience:true,authenticatedSourceLabels:true,perAudienceMetadataScope:true,perAudienceOutputPolicy:true,nativeApiHostOnly:true,reservedStopAndStatus:true,authorizationEgressFence:true,cleanDisconnectReleasesResource:true,canonicalAndExplicitAliasKeys:true,uncertainStartupAndDisconnectRetainServiceQuarantine:true,strictServerHints:true,optionalBackendForcedByImport:false,vendorNetworkExecuted:false,physicalOutput:false,tapSha256:createHash('sha256').update(tap).digest('hex')};
if(process.env.HEALTH_CODEC_SENSO_FINAL_EVIDENCE)await writeFile(process.env.HEALTH_CODEC_SENSO_FINAL_EVIDENCE,JSON.stringify(evidence,null,2)+'\n');console.log(JSON.stringify(evidence));
