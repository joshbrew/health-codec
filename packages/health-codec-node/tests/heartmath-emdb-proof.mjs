import { proveEmWaveDatabaseHttp } from "./heartmath-emdb-http-proof.mjs";
console.log(JSON.stringify(await proveEmWaveDatabaseHttp(process.argv[2])));
