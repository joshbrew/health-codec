import {startMyFitnessPalWorker} from '../integrations/myfitnesspal/files/myfitnesspal-worker.js';
const scope=globalThis as unknown as {postMessage(message:unknown):void;addEventListener(type:'message',listener:(event:MessageEvent)=>void):void};
startMyFitnessPalWorker({postMessage:message=>scope.postMessage(message),onMessage:listener=>scope.addEventListener('message',event=>listener(event.data))});
