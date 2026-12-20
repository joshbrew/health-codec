import {createTeslasuitOutput} from 'health-codec-node/teslasuit/output';
import type {TeslasuitOutputReceipt} from 'health-codec-node/teslasuit/output';
import type {TeslasuitSdkConnection} from 'health-codec-node/teslasuit/host';
import type {TsAsset,TsMapping2dBoneContent} from 'health-codec/local/teslasuit';
declare const connection:TeslasuitSdkConnection,asset:TsAsset,channel:TsMapping2dBoneContent;
const output=createTeslasuitOutput(connection,{maxHoldMs:500,maxStartMs:1000,profiles:{
 pulse:{kind:'touch',params:[{type:2,value:1n}],channels:[channel]},
 sequence:{kind:'asset',asset,maximumDurationMs:100n},
 resistance:{kind:'force',configs:[{bone:18,angle:12.5,hardness_percent:10,lock_direction:3}]},
}});
const receipt:Promise<TeslasuitOutputReceipt>=output.run('pulse',{holdMs:100});
// @ts-expect-error Only configured profile names are callable.
output.run('arbitrary',{holdMs:100});
// @ts-expect-error Callers select fixed host profiles;live parameter/angle overrides are not request fields.
output.run('pulse',{holdMs:100,amplitude:999});
// @ts-expect-error Native uint64 parameter values require bigint.
createTeslasuitOutput(connection,{maxHoldMs:1,maxStartMs:1,profiles:{x:{kind:'touch',params:[{type:2,value:1}],channels:[channel]}}});
// @ts-expect-error Asset/mapping memory is a branded native handle,not a JavaScript DTO.
createTeslasuitOutput(connection,{maxHoldMs:1,maxStartMs:1,profiles:{x:{kind:'asset',asset:{},maximumDurationMs:1n}}});
const last:TeslasuitOutputReceipt|null=connection.stats().output?.lastReceipt??null;
void[receipt,last];
