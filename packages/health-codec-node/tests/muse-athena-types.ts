import {createHealthApi} from 'health-codec/api';
import {brainFlowProfileDevice,brainFlowProfiles} from 'health-codec-node/profiles';
const head=createHealthApi({head:brainFlowProfileDevice('muse-s-athena',{metrics:['eeg','nirs']})}).device('head');
const preset:0|1|2=brainFlowProfiles['muse-s-athena'].metrics.nirs.preset;void preset;
const nativeField:'optical_channels'=brainFlowProfiles['muse-s-athena'].metrics.nirs.field;void nativeField;
const result=await head.getNirs();if(result.status==='ok'){const values:Float64Array=result.data.nirs.channels[0].values;const nativeRows:number=result.raw.channels.length;void [values,nativeRows];}
const ready=await head.api.connection().ready;
const optical:readonly number[]|undefined=ready.descriptors[0].metadata.description.optical_channels;void optical;
// @ts-expect-error Athena exposes raw optical channels, not a native PPG getter.
brainFlowProfileDevice('muse-s-athena',{metrics:['ppg']});
// @ts-expect-error No inferred oxygen saturation getter is added.
brainFlowProfileDevice('muse-s-athena',{metrics:['oxygenSaturation']});
