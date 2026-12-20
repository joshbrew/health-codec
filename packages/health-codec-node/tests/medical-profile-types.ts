import {createHealthApi} from 'health-codec/api';
import {brainFlowProfileDevice} from 'health-codec-node/profiles';
declare const source:{targetUserId:string;connectionId:string;deviceId:string;transport:'serial'};
const galea=createHealthApi({head:brainFlowProfileDevice('galea',{metrics:['eog','ppg','eda']})}).device('head');
const r=await galea.getEog();if(r.status==='ok'){const values:Float64Array=r.data.eog.channels[0].values;void values;}
const pieeg=createHealthApi({head:brainFlowProfileDevice('pieeg')}).device('head');
// @ts-expect-error PiEEG live setup requires an explicit SPI device path in native serial_port.
pieeg.setup({libraryPath:'native',source});
// @ts-expect-error EE410 is EMG-only in the native descriptor.
brainFlowProfileDevice('ant-neuro-ee-410',{metrics:['eeg']});
// @ts-expect-error EE411 has no native EMG rows.
brainFlowProfileDevice('ant-neuro-ee-411',{metrics:['emg']});
const emg=createHealthApi({head:brainFlowProfileDevice('ant-neuro-ee-511',{metrics:['emg']})}).device('head');
const native=emg.api.connection();void native;
