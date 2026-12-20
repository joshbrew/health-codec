// src/workers/fit-browser.ts
import { startFitWorker } from "../files/fit-worker.js";
var scope = globalThis;
startFitWorker({ postMessage: (message, transfer = []) => scope.postMessage(message, transfer), onMessage: (listener) => scope.addEventListener("message", (event) => listener(event.data)) });
