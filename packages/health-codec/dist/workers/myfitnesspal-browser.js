// src/workers/myfitnesspal-browser.ts
import { startMyFitnessPalWorker } from "../files/myfitnesspal-worker.js";
var scope = globalThis;
startMyFitnessPalWorker({ postMessage: (message) => scope.postMessage(message), onMessage: (listener) => scope.addEventListener("message", (event) => listener(event.data)) });
