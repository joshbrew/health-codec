import {masimoAscii1Device} from 'health-codec/local/masimo';
import {openTcpPort} from 'health-codec-node/ports';
/** Trusted configured serial-to-TCP endpoint. Never accept arbitrary browser-selected hosts/patient assignments. */
export function createDevices() {
  const host=process.env.HEALTH_CODEC_MASIMO_HOST,
    port=Number(process.env.HEALTH_CODEC_MASIMO_PORT),
    targetUserId=process.env.HEALTH_CODEC_MASIMO_OWNER,
    deviceId=process.env.HEALTH_CODEC_MASIMO_DEVICE,
    lineEnding=process.env.HEALTH_CODEC_MASIMO_LINE_ENDING;
  if(!host||!targetUserId||!deviceId||!Number.isSafeInteger(port)||port<1||port>65535||!['crlf','lf'].includes(lineEnding))
    throw Error('Configure the trusted Masimo host,port,owner,device and confirmed line ending');
  return {monitor:{device:masimoAscii1Device({
    profile:'radical7-service-4649a',lineEnding,
    source:{targetUserId,deviceId,connectionId:'masimo-bridge',transport:'tcp'},
    ...(process.env.HEALTH_CODEC_MASIMO_SERIAL?{expectedSerialNumber:process.env.HEALTH_CODEC_MASIMO_SERIAL}:{}),
    openPort:signal=>openTcpPort({host,port,signal,readTimeoutMs:null}),
  }),setup:{}}};
}
