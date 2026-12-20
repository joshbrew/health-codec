import {createHealthApi} from '../dist/api/index.js';
import {emotivDevice,type CortexDeviceOptions,type CortexParams,type CortexStream,type CortexBatch} from '../dist/local/emotiv.js';
declare const options:Omit<CortexDeviceOptions,'onBatch'>;
const board=createHealthApi({headset:emotivDevice({eeg:'eeg',events:['dev','met','sys']},options)}).device('headset');await board.start({});
const reading=await board.getEeg();if(reading.status==='ok'){const kind:'eeg'=reading.data.eeg.kind;const native=reading.data.eeg.samples[0].eeg;const seconds:number=reading.data.eeg.samples[0].time;const wire:readonly string[]=reading.raw.frames;void kind;void native;void seconds;void wire;}
const event=await board.getEvents();if(event.status==='ok'&&event.data.events.kind==='met'){const native:readonly(number|boolean|null)[]=event.data.events.samples[0].met;void native;}
const profile=await board.api.connection().call('queryProfile',{});const name:string|undefined=profile.result[0]?.name;void name;
const record=await board.api.connection().call('createRecord',{title:'Explicit owned record'});const id=record.result.record?.uuid;void id;
await board.api.connection().call('exportRecord',{recordIds:['explicit-record'],folder:'host-approved-folder',streamTypes:['EEG'],format:'EDFPLUS'});
await board.api.connection().rpc.call('configMapping',{cortexToken:'host-private-token',status:'get'});
await board.api.connection().call('createSubject',{subjectName:'Explicit consented subject',dateOfBirth:'1994-03-19',attributes:[{name:'Handedness',value:'Right'}]});
const records=await board.api.connection().call('queryRecords',{query:{startDatetime:{from:'2026-01-01T00:00:00Z'},duration:{from:10}},orderBy:[{startDatetime:'DESC'}],limit:10});
const storedMarker:number|string|undefined=records.result.records?.[0].markers?.[0].value;void storedMarker;
// @ts-expect-error Native export version does not accept the enclosing format's enum.
await board.api.connection().call('exportRecord',{recordIds:['explicit-record'],folder:'host-folder',streamTypes:['EEG'],format:'CSV',version:'EDF'});
// @ts-expect-error Duration query uses numeric native bounds, not date strings.
await board.api.connection().call('queryRecords',{query:{duration:{from:'yesterday'}},orderBy:[{startDatetime:'DESC'}]});
// @ts-expect-error Managed calls cannot retarget another user's session.
await board.api.connection().call('createRecord',{title:'bad',session:'foreign'});
// @ts-expect-error Explicit native record creation requires a title.
await board.api.connection().call('createRecord',{});
// @ts-expect-error Native stream names are the documented Cortex vocabulary.
const stream:CortexStream='ppg';
// @ts-expect-error Licensed activation is an explicit supported native status.
const session:CortexParams['createSession']={cortexToken:'host-token',status:'record-everything'};
declare const batch:CortexBatch<'dev'>;const nested=batch.descriptor.cols[2];void nested;void stream;void session;
