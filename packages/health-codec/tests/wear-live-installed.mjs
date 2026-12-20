import{readFile}from'node:fs/promises';
import{proveWearLive}from'./wear-live-proof.mjs';
const fixture=JSON.parse(await readFile(new URL('./wear-samsung-native.json',import.meta.url),'utf8'));
console.log(JSON.stringify(await proveWearLive(()=>import('health-codec/local/wear'),()=>import('health-codec/api'),()=>import('health-codec/api/local-sources'),fixture)));
