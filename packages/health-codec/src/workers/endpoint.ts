import { SignalProcessor } from '../processing/processor.js';
import { transferBuffers } from './client.js';
export function createSignalEndpoint(post: (message: unknown, transfer: ArrayBuffer[]) => void) {
  let processor: SignalProcessor | undefined;
  return (message: any) => {
    try {
      let result: unknown, transfer: ArrayBuffer[] = [];
      if (message.type === 'init') {
        if (processor) throw new Error('Processor already initialized');
        processor = new SignalProcessor(message.config);
      } else {
        if (!processor) throw new Error('Processor not initialized');
        switch (message.type) {
          case 'process': {
            const block = processor.process(message.block, { inPlace: true }); result = block; transfer = transferBuffers(block); break;
          }
          case 'reset': processor.reset(); break;
          case 'release': processor.release(message.source, message.streamId); break;
          default: throw new TypeError('Unknown worker request');
        }
      }
      post({ id: message.id, result }, transfer);
    } catch (error) {
      const e = error instanceof Error ? error : new Error(String(error));
      post({ id: message.id, error: { name: e.name, message: e.message } }, []);
    }
  };
}
