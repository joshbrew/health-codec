import{registerHooks}from'node:module';import assert from'node:assert/strict';
const hook=registerHooks({load(url,context,next){assert.ok(!/node_modules\/(koffi|ws|zeromq|rclnodejs|h5wasm)\//.test(url));return next(url,context);}});
const{runSensoConnectionProof}=await import('./flow.mjs');const proof=await runSensoConnectionProof();hook.deregister();console.log(JSON.stringify({...proof,strictSelectedSourceHints:true,inertImportWithoutOptionalPeers:true}));
