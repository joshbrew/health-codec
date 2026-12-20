// src/workers/recording-browser.ts
import { startRecordingWorker } from "../files/recording-worker.js";
var scope = globalThis;
startRecordingWorker({ postMessage: (message, transfer = []) => scope.postMessage(message, transfer), onMessage: (listener) => scope.addEventListener("message", (event) => listener(event.data)) });
