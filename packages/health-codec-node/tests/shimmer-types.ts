import {createHealthApi} from 'health-codec/api';import {brainFlowProfileDevice} from 'health-codec-node/profiles';
declare const source:{targetUserId:string;connectionId:string;deviceId:string;transport:'file'};
const head=createHealthApi({head:brainFlowProfileDevice('shimmer3',{metrics:['ecg','eda','temperature']})}).device('head');
await head.setup({source,libraryPath:'/sdk/BoardController.dll',params:{serial_port:'COM5'}});
await head.setup({source,libraryPath:'/sdk/BoardController.dll',playback:true,params:{file:'/synthetic.tsv'}});
const r=await head.getEcg();if(r.status==='ok'){const native:Float64Array=r.data.ecg.channels[0].values;void native;}
const ready=await head.api.connection().ready;const sdkIntegerHz:number|undefined=ready.descriptors[0].metadata.samplingRate?.reportedHz;void sdkIntegerHz;
// @ts-expect-error Shimmer3 requires an explicit paired SPP port for live acquisition.
head.setup({source,libraryPath:'/sdk/BoardController.dll'});
// @ts-expect-error Discovery cannot replace the required native serial port.
head.setup({source,libraryPath:'/sdk/BoardController.dll',allowDiscovery:true});
// @ts-expect-error No PPG row is documented in this SDK profile.
brainFlowProfileDevice('shimmer3',{metrics:['ppg']});
