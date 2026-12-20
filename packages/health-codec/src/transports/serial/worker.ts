import type { SerialPortHandle } from './options.js';
import { createSerialSession } from './session.js';
import { serialProfiles, type SerialProfile } from './profile.js';
export type { SerialProfile, SerialFrameCodec, InterleavedSettings } from './profile.js';
export { interleavedProfile } from './profile.js';
/** Call from a dedicated module worker. Register custom codecs by importing ordinary JS modules here. */
export function startSerialWorker(profiles: Readonly<Record<string, SerialProfile>> = serialProfiles) {
  const session = createSerialSession({
    async getPorts() {
      const serial = (navigator as Navigator & { serial?: { getPorts(): Promise<SerialPortHandle[]> } }).serial;
      if (!serial) throw new Error('Web Serial is unavailable in this worker');
      return serial.getPorts();
    },
    post: (message, transfer = []) => globalThis.postMessage(message, { transfer })
  }, profiles);
  globalThis.addEventListener('message', (event: MessageEvent) => session.handle(event.data));
}
