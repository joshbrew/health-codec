// src/workers/cronometer-browser.ts
import { startCronometerWorker } from "../files/cronometer-worker.js";
var scope = globalThis;
startCronometerWorker({ postMessage: (message) => scope.postMessage(message), onMessage: (listener) => scope.addEventListener("message", (event) => listener(event.data)) });
