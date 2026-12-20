import{helioStrapDevice,type HeartRateReading,type HelioStrapSetup}from'health-codec/local/helio-strap';import{createHealthApi}from'health-codec/api';
import{createCapacitorBluetooth,type CapacitorBleClient}from'health-codec/local/capacitor';
declare const setup:HelioStrapSetup;
declare const hostBleClient:CapacitorBleClient;
async function hints(){const strap=createHealthApi({strap:helioStrapDevice()}).device('strap');await strap.start(setup);const result=await strap.getHeartRate();if(result.status==='ok'){const raw:HeartRateReading=result.raw;const rr:Float64Array=raw.rrIntervalsMs;const bpm:number=raw.hr;void rr;void bpm;}
 for await(const result of strap.stream('heartRate')){if(result.status==='ok'){const rr:Float64Array=result.raw.rrIntervalsMs;void rr;}break;}
 const native=strap.api.connection();const deviceId:string=native.source.deviceId;void deviceId;
 // @ts-expect-error This handle does not promise raw PPG.
 strap.getPpg();
 // @ts-expect-error Broadcast confirmation is a boolean,not an inferred string setting.
 strap.start({...setup,heartRatePushEnabled:'yes'});
 // @ts-expect-error A vendor cloud login is not part of the native setup.
 strap.start({...setup,apiKey:'not-used'});
 await strap.disconnect();const bluetooth=createCapacitorBluetooth(hostBleClient);await bluetooth.initialize();await strap.start({...setup,device:undefined,bluetooth});await strap.disconnect();await bluetooth.close();}
void hints;
