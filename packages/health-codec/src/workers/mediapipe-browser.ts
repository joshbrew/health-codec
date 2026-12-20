import { startMediaPipeWorker } from "../integrations/mediapipe/worker.js";
const scope = globalThis as unknown as {
  postMessage(value: unknown, transfer: Transferable[]): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent) => void,
  ): void;
};
startMediaPipeWorker({
  postMessage: (value, transfer = []) => scope.postMessage(value, transfer),
  onMessage: (listener) =>
    scope.addEventListener("message", (event) => listener(event.data)),
});
