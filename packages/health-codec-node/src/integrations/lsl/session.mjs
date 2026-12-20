import { NativeSession } from '../../native/session.mjs';

export function createLslSession(options) {
  return new NativeSession({ ...structuredClone(options), kind: 'lsl' });
}

export function createLslOutlet(options) {
  return new NativeSession({ ...structuredClone(options), kind: 'lsl-outlet' });
}

export async function resolveLslStreams(options) {
  const session = new NativeSession({ ...structuredClone(options), kind: 'resolve-lsl' });
  try {
    return await session.ready;
  } finally {
    await session.close();
  }
}
