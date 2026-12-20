import{readFile}from'node:fs/promises';import{proveSamsungRunning}from'./samsung-running-proof.mjs';
const fixture=JSON.parse(await readFile(new URL('./wear-samsung-running.json',import.meta.url),'utf8'));
console.log(JSON.stringify(await proveSamsungRunning(()=>import('health-codec/local/samsung/running'),()=>import('health-codec/api'),fixture)));
