import { createSignalEndpoint } from './endpoint.js';
const endpoint = createSignalEndpoint((message, transfer) => globalThis.postMessage(message, { transfer }));
globalThis.addEventListener('message', (event: MessageEvent) => endpoint(event.data));
