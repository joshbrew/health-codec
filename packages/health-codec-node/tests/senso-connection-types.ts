import{connectSenso}from'health-codec-node/senso';
import type{SensoConnectionOptions,SensoConnection,SensoNativeStats}from'health-codec-node/senso';
const base={remote:{address:'127.0.0.1',port:53451},source:{targetUserId:'p',connectionId:'s',deviceId:'glove'},selection:{mac:'aa:bb:cc:dd:ee:ff',hand:'lh' as const}};
const dk3=connectSenso({...base,protocol:'dk3',transport:'udp',local:{address:'127.0.0.1',port:0},keepalive:{intervalMs:100}});
const narrow:Promise<SensoConnection<'dk3'>>=dk3;
async function native(){const c=await dk3,frame=await c.read();if(frame?.frame.kind==='raw_data'){const sample:readonly number[]|undefined=frame.frame.packet.data.imu_8;void sample;}if(frame?.scope==='endpoint-metadata'){const kind:'unknown'=frame.frame.kind;void kind;}const s:SensoNativeStats|null=await c.inspect();await c.sendQuery({type:'ping'});await c.close();void s;}
const driver=connectSenso({...base,protocol:'driver',transport:'tcp'});
async function older(){const c=await driver;
 // @ts-expect-error DK3 query is unavailable on the driver profile.
 await c.sendQuery({type:'ping'});
 const r=await c.read();
 // @ts-expect-error Driver protocol does not declare raw_data samples.
 if(r?.frame.kind==='raw_data')void r;
}
// @ts-expect-error Earlier driver has no reviewed UDP client route.
const invalid:SensoConnectionOptions={...base,protocol:'driver',transport:'udp',local:{address:'127.0.0.1',port:1}};
// @ts-expect-error Positive output has no dispatch RPC in this source owner.
dk3.then(c=>c.sendQuery({type:'vibration',data:{type:0,code:20}}));
void[narrow,native,older,invalid];
