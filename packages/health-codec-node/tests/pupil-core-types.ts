import {createPupilCoreNodeTransport,type PupilCoreZmqModule} from 'health-codec-node/pupil-core';
import {pupilCoreDevice,connectPupilCore} from 'health-codec/local/pupil-core';
declare const zmq:PupilCoreZmqModule;
const openTransport=createPupilCoreNodeTransport({host:'127.0.0.1',zmq,receiveHighWaterMark:4}),source={targetUserId:'owner',connectionId:'test',deviceId:'explicit-instance',transport:'pupil-core-zmq'};
const definition=pupilCoreDevice({gaze:'gaze',pupil:'pupil',video:'frame'},{source,openTransport});void definition;
const c=await connectPupilCore({source,openTransport}),r=await c.call('getTime',undefined);const nativeSeconds:number=r.data;void nativeSeconds;
// @ts-expect-error Explicit raw frame formats retain native names; sensor mapping is concrete.
pupilCoreDevice({video:'camera'},{source,openTransport});
