import { createBrainFlowSession,createLslSession,createLslOutlet,resolveLslStreams } from 'health-codec-node';
import { startNativeGateway } from 'health-codec-node/gateway';
import { createBrowserGatewaySession } from 'health-codec/bridges/browser';
import { createHealthApi } from 'health-codec/api';
import { brainFlowDevice } from 'health-codec-node/brainflow';
import { lslDevice } from 'health-codec-node/lsl';
const source={targetUserId:'p',connectionId:'c',deviceId:'d',transport:'native'};
const options={libraryPath:'/operator-provided-library',source};
const board=createBrainFlowSession({...options,boardId:-1,presets:[0],channels:{0:{1:{unit:'uV',label:'EEG'}}}});
void board.read();void board.insertMarker(1);void board.close();
void board.readWithRaw(0).then(pair => {
  if (pair) {
    const values: Float64Array = pair.raw.channels[0].values;
    void [values, pair.processed?.channels[0].values];
  }
});
const devices = createHealthApi({
  board: brainFlowDevice({ eeg: { preset: 0, channels: ['row:1'] } }, { preserveRaw: true }),
  inlet: lslDevice(['eeg'], { preserveRaw: true }),
});
void devices.device('board').getEeg().then(reading => {
  if (reading.status === 'ok') {
    const row: `row:${number}` = reading.raw.channels[0].key;
    const filtered: Float64Array = reading.data.eeg.channels[0].values;
    void [row, filtered];
  }
});
void devices.device('inlet').api.connection().readWithRaw();
const inlet=createLslSession({...options,selector:{property:'uid',value:'chosen'},includeXml:true});void inlet.clockCorrection();
void resolveLslStreams({libraryPath:options.libraryPath,selector:{property:'type',value:'EEG'}});
const outlet=createLslOutlet({...options,outlet:{name:'Markers',type:'Markers',sourceId:'unique',format:'string',sampleRateHz:0,channels:[{key:'marker',unit:'code'}]}});void outlet.clock();
void startNativeGateway({allowedOrigins:['http://127.0.0.1:4174'],streams:{approved:{name:'Selected inlet',create:()=>inlet,operations:['read','readWithRaw','clockCorrection']}}});
const browser=createBrowserGatewaySession({url:'ws://127.0.0.1:1234/health-codec',token:'operator-provided-ephemeral-token',streamId:'approved'});void browser.read();browser.close();
