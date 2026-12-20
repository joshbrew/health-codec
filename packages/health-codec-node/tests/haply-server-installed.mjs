import{runHaplyServerProof}from'./flow.mjs';
console.log(JSON.stringify(await runHaplyServerProof(JSON.parse(process.argv[2]),{sockets:false})));
