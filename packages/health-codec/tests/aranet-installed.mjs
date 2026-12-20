import{proveAranetFinal}from'./aranet-final-proof.mjs';
import{spawnSync}from'node:child_process';
if(!process.env.HEALTH_CODEC_TYPESCRIPT_PATH)throw Error('Provide the host development TypeScript compiler for strict offline declaration checks');
const types=spawnSync(process.execPath,[process.env.HEALTH_CODEC_TYPESCRIPT_PATH,'--noEmit','--strict','--skipLibCheck','false','--target','ES2022','--module','NodeNext','--moduleResolution','NodeNext','consumer.ts'],{encoding:'utf8'});if(types.status!==0)throw Error(types.stdout||types.stderr||'Strict installed declaration check failed');
console.log(JSON.stringify({...await proveAranetFinal(()=>import('health-codec/local/aranet'),()=>import('health-codec/api'),()=>import('./aranet-fixture.mjs'),()=>import('./aranet-history-fixture.mjs'),()=>import('./aranet-control-fixture.mjs'),()=>import('health-codec/local/capacitor')),strictInstalledDeclarations:true}));
