import { startPupilCoreImageWorker } from "../integrations/pupil-core/image-worker.js";
const scope = globalThis as unknown as {
  postMessage(message: unknown, transfer: Transferable[]): void;
  addEventListener(
    type: "message",
    listener: (event: MessageEvent) => void,
  ): void;
};
startPupilCoreImageWorker({
  postMessage: (message, transfer = []) => scope.postMessage(message, transfer),
  onMessage: (listener) =>
    scope.addEventListener("message", (event) => listener(event.data)),
});
