import{proveOnePlus}from'./oneplus-proof.mjs';
console.log(JSON.stringify(await proveOnePlus(()=>import('health-codec/local/oneplus'),()=>import('health-codec/api'),()=>import('health-codec/local/wear'),()=>import('health-codec/local/wear/device'))));
