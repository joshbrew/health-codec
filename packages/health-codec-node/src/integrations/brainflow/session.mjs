import { NativeSession } from '../../native/session.mjs';

export function createBrainFlowSession(options) {
  return new NativeSession({ ...structuredClone(options), kind: 'brainflow' });
}
