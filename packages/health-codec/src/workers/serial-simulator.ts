/** Demo only: synthetic serial bytes, never navigator.serial or physical hardware. */
import { createSerialSession } from '../transports/serial/session.js';
const frames = 500, bytes = new Uint8Array(frames * 4), view = new DataView(bytes.buffer);
for (let i = 0; i < frames; i++) {
  const t = i / 100;
  view.setInt16(i * 4, Math.round(1000 + 300 * Math.sin(2 * Math.PI * 1.2 * t) + 40 * Math.sin(2 * Math.PI * 33 * t)), true);
  view.setInt16(i * 4 + 2, Math.round(1200 + 250 * Math.sin(2 * Math.PI * 1.2 * t + 0.2)), true);
}
let opened = false, offset = 0, chunkIndex = 0;
const stream = new ReadableStream<Uint8Array>({ pull(controller) {
  if (offset >= bytes.length) { controller.close(); return; }
  const n = [1, 7, 19, 2, 31][chunkIndex++ % 5]; controller.enqueue(bytes.slice(offset, offset + n)); offset += n;
} }, { highWaterMark: 0 });
const port = {
  getInfo: () => ({ usbVendorId: 65535, usbProductId: 1 }),
  get readable() { return opened ? stream : null; },
  async open() { opened = true; }, async close() { opened = false; }
};
const session = createSerialSession({ getPorts: async () => [port], now: () => 1000, post: (message, transfer = []) => globalThis.postMessage(message, { transfer }) });
globalThis.addEventListener('message', (event: MessageEvent) => session.handle(event.data));
