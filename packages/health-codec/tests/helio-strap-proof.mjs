import{helioStrapFixture}from'./helio-strap-fixture.mjs';
export async function proveHelioStrap(importSource,importApi){
 const{helioStrapDevice}=await importSource(),{createHealthApi}=await importApi(),f=helioStrapFixture();
 const h=createHealthApi({strap:helioStrapDevice()}).device('strap');
 const action=await h.setup({...f.options,heartRatePushEnabled:false});if(action.status!=='action-required'||f.calls.length)throw Error('Missing inert broadcast setup guidance');
 await h.start(f.options);const pending=h.getHeartRate();await new Promise(r=>setTimeout(r,0));f.characteristic.emit([0x1f,0x58,2,0x34,0x12,0,4,0,2]);const result=await pending;
 if(result.status!=='ok'||result.raw!==result.data.heartRate||result.raw.hr!==600||result.raw.timestamp!==1234||result.raw.rrIntervalsMs[0]!==1000||result.raw.rrIntervalsMs[1]!==500||result.raw.energyExpendedKj!==0x1234||result.raw.sensorContact!=='detected'||result.raw.source.targetUserId!=='fixture-owner')throw Error('Decoded standard fields changed');
 await h.disconnect();if(f.calls.filter(c=>c[0]==='disconnect').length!==1||f.calls.filter(c=>c[0]==='stopNotifications').length!==1)throw Error('Invalid GATT close');
 return {broadcastGuidance:true,canonicalStandardDecoder:true,nativeBpmRrContactEnergy:true,hostReceiptClock:true,pinnedSource:true,cleanClose:true,vendorPrivateProtocol:false,proprietarySdk:false,physicalHelio:false,syntheticStandardService:true};
}
