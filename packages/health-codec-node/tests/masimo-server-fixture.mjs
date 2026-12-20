import {masimoAscii1Device} from 'health-codec/local/masimo';
import {openTcpPort} from 'health-codec-node/ports';
export function createDevices() {
  const port=Number(new URL(import.meta.url).searchParams.get('port'));
  return {monitor:{device:masimoAscii1Device({
    profile:'radical7-service-4649a',lineEnding:'crlf',expectedSerialNumber:'0000070986',
    source:{targetUserId:'fixture-owner',connectionId:'synthetic-stream',deviceId:'fixture-radical7',transport:'tcp'},
    openPort:signal=>openTcpPort({host:'127.0.0.1',port,signal,readTimeoutMs:null}),
  }),setup:{}}};
}
