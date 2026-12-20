import { createCapacitorBluetooth, type CapacitorBleClient } from 'health-codec/local/capacitor';
import { connectHeartRate } from 'health-codec/local';
import { connectStandardBle, standardBleProfiles } from 'health-codec/local/standard';
import { connectPolar } from 'health-codec/local/polar';
import { connectBangle } from 'health-codec/local/bangle';
import { connectDeviceBle, deviceProfiles, createDeviceStream, deviceReadingToSignalBlock, encodeMuseCommand } from 'health-codec/local/devices';
import { createDeviceDecodeWorker, connectDeviceSerial } from 'health-codec/local/devices/worker';
export async function typecheck(client: CapacitorBleClient) {
  const bluetooth = createCapacitorBluetooth(client);
  await bluetooth.initialize();
  await connectHeartRate({ bluetooth, targetUserId:'u', connectionId:'h', onMeasurement:r=>console.log(r.hr) });
  await connectStandardBle({ bluetooth, targetUserId:'u', connectionId:'s', profiles:[standardBleProfiles.bloodPressure], onMeasurement:r=>console.log(r.measurement) });
  await connectPolar({ bluetooth, targetUserId:'u', connectionId:'p', onBlock:b=>console.log(b) });
  await connectBangle({ bluetooth, targetUserId:'u', connectionId:'b', onBatch:b=>console.log(b) });
  const worker = await createDeviceDecodeWorker({profile:'muse',streams:['eeg0']});
  const connection = await connectDeviceBle({bluetooth,profile:'muse',streams:['eeg0'],targetUserId:'u',connectionId:'m',decode:worker.decode,onReading:r=>{
    const block=deviceReadingToSignalBlock(r,{sequence:0,sampleRateHz:256,startTimeMs:0,clockId:'device:boot',channels:[{key:'TP9',unit:'uV',scale:0.48828125}]});console.log(block);
  }});
  await connection.write(encodeMuseCommand('h')); await connection.read('180f','2a19');
  await connectDeviceSerial({profile:'cyton',targetUserId:'u',connectionId:'serial',onReading:r=>console.log(r)});
  createDeviceStream({profile:deviceProfiles.nrf5x,stream:'eeg'}); await worker.close(); await bluetooth.close();
}
