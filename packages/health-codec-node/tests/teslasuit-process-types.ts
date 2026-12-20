import {createTeslasuitProcessHost} from 'health-codec-node/teslasuit/process';
import type {TeslasuitProcessOptions,TeslasuitProcessClose} from 'health-codec-node/teslasuit/process';
import {teslasuitServerModule} from 'health-codec-node/teslasuit/server';
import type {TeslasuitServerDefinitions} from 'health-codec-node/teslasuit/server';
import {teslasuitDevice} from 'health-codec/local/teslasuit';
declare const backend:TeslasuitProcessOptions;
const host=createTeslasuitProcessHost(backend);
const selection={device:{uuid:new Uint8Array(16)},productType:1 as const,deviceSide:0 as const};
const device=teslasuitDevice({host,sourceId:'chosen',selection,expectedSdkVersion:{major:2,minor:5,patch:1,build:7},streams:{rawPpg:'owned'}});
const close:Promise<TeslasuitProcessClose>=device.api.connection().close();
const status=host.api.inspect();
// @ts-expect-error The process proxy exposes no raw native pointer handles.
device.api.connection().handle;
// @ts-expect-error The stock read-only runner has no actuator command RPC.
host.api.ts_haptic_play_playable;
const registry=teslasuitServerModule({backend,resourceId:'sdk-domain',audience:[{subject:'owner',targetUserId:'participant'}],sourceId:'chosen',selection,expectedSdkVersion:{major:2,minor:5,patch:1,build:7},streams:{rawPpg:'owned'}});
declare const remote:TeslasuitServerDefinitions<{rawPpg:'owned'}>;
const stats=remote.suit.commands.status;
// @ts-expect-error Unselected EMG getter is not in the remote schema.
remote.suit.getEmg;
// @ts-expect-error Output is never an advertised remote command.
remote.suit.commands.run;
void[close,status,registry,stats];
