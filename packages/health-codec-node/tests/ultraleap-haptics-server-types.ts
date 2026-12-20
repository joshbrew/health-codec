import {
  ultraleapHapticsServerModule,
  type UltraleapHapticsServerConfiguration,
  type UltraleapHapticsServerDefinitions,
} from 'health-codec-node/ultraleap-haptics/server';
import { connectHealthServer } from 'health-codec/api/remote';

const config = {
  resourceId: 'lab-hdk',
  audience: [{ subject: 'owner', targetUserId: 'participant' }],
  device: {
    pythonExecutable: '/python', libraryPath: '/sdk.dll',
    profile: 'ultraleap-haptics-4.1.1-windows-x64-hdk-rec192',
    selection: {
      kind: 'device', candidateIndex: 1,
      identifier: new Uint8Array([1]), modelName: new Uint8Array([2]), serialNumber: new Uint8Array([3]),
    },
    mode: 'nonemitting-monitor', historyMode: 'peek',
  },
} satisfies UltraleapHapticsServerConfiguration;
ultraleapHapticsServerModule(config);
// @ts-expect-error The remote registry preserves SDK history.
ultraleapHapticsServerModule({ ...config, device: { ...config.device, historyMode: 'consume' } });

async function checkHints() {
  const client = await connectHealthServer<UltraleapHapticsServerDefinitions>('http://127.0.0.1:9999', { token: 'ephemeral-test-token' });
  const board = await client.start('device');
  const reading = await board.getActivity();
  if (reading.status === 'ok') {
    const time: number = reading.data.activity.points[0].time;
    const packed: Uint8Array = reading.raw.reading.raw;
    void [time, packed];
  }
  const status = await board.command('status');
  if (status.status === 'ok' && status.data.cleanup) {
    const physicalStop: false = status.data.cleanup.physicalStopAcknowledged;
    void physicalStop;
  }
  // @ts-expect-error Native methods are host-local.
  board.api.connection();
  // @ts-expect-error Only status is a remote command.
  await board.command('ulh_device_hape_start', {});
}
void checkHints;
