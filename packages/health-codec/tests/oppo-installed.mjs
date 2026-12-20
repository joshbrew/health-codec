import{proveOppo}from'./oppo-proof.mjs';
console.log(JSON.stringify(await proveOppo(()=>import('health-codec/local/oppo'),()=>import('health-codec/api'))));
