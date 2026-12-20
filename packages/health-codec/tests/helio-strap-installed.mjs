import{proveHelioStrap}from'./helio-strap-proof.mjs';console.log(JSON.stringify(await proveHelioStrap(()=>import('health-codec/local/helio-strap'),()=>import('health-codec/api'))));
