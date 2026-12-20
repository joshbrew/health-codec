import {
  createHealthService,
  startHealthDemoServer,
  type HealthServerFactory,
} from 'health-codec-node/server';
import { brainFlowDevice } from 'health-codec-node/api';
import {nodeBackendRequirements,nodeBackendStatus,OptionalBackendError,type NodeBackendId} from 'health-codec-node/backends';
const backend:NodeBackendId='snirf-hdf5';
const installed:boolean=nodeBackendStatus(backend).installed;
const installCommand:string=nodeBackendRequirements[backend].install;
const errorCode:'BACKEND_MISSING'|'BACKEND_LOAD_FAILED'=new OptionalBackendError('websocket','BACKEND_MISSING').code;
void [installed,installCommand,errorCode];
// @ts-expect-error Backend identifiers are fixed; never arbitrary import paths.
nodeBackendStatus('untrusted/package');
const createDevices: HealthServerFactory = (context) => ({
  board: {
    device: brainFlowDevice({ eeg: { preset: 0 } }),
    setup: { libraryPath: '/host/path', source: context.source('board', 'brainflow'), boardId: -1 },
  },
});
void createDevices;
const service = createHealthService({
  moduleUrl: new URL('file:///host/devices.mjs'),
  authorize: (auth) =>
    auth.token ? { subject: 'principal', targetUserId: 'owner', deviceIds: ['board'] } : null,
  resourceKeys: { board: 'one-board' },
  cleanupTimeoutMs: 7000,
});
void service.close().then(receipt=>{const forced:boolean=receipt.forced;void forced;});
void service
  .request({ transport: 'custom', token: 'local' }, undefined, { operation: 'list' })
  .then((reply) => {
    const bytes: Uint8Array = reply.bytes;
    void bytes;
  });
void startHealthDemoServer({ moduleUrl: 'file:///host/devices.mjs', deviceIds: ['board'] });
void startHealthDemoServer({ moduleUrl: 'file:///host/devices.mjs', deviceIds: ['board'], sockets: true });
// @ts-expect-error A production service requires authorization.
createHealthService({ moduleUrl: 'file:///host/devices.mjs' });

import { exposeHealthDevice } from 'health-codec-node/server';
const boardDefinition = brainFlowDevice({ eeg: { preset: 0 } });
exposeHealthDevice(
  boardDefinition,
  {
    libraryPath: '/host/path',
    boardId: -1,
    source: { targetUserId: 'owner', connectionId: 'c', deviceId: 'd', transport: 'brainflow' },
  },
  {
    onReading(reading) {
      if (reading.status === 'ok') {
        const time: Float64Array = reading.raw.timestamps;
        void time;
      }
    },
  },
);
// @ts-expect-error Native SDK setup requires libraryPath,source and boardId.
exposeHealthDevice(boardDefinition, { token: 'not-native-setup' });

// LSL correction is a different workflow from a BrainFlow marker/descriptor.
exposeHealthDevice(
  boardDefinition,
  {
    libraryPath: '/host/path',
    boardId: -1,
    source: { targetUserId: 'owner', connectionId: 'c', deviceId: 'd', transport: 'brainflow' },
  },
  // @ts-expect-error Only declared BrainFlow commands can be exposed.
  { commands: ['clockCorrection'] },
);
