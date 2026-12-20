import {createNeonNodeStreamFactory,measureNeonTimeOffset,openNeonStatusSocket} from 'health-codec-node/neon';
import {createHealthApi} from 'health-codec/api';
import {neonDevice,createNeonClient,type NeonSessionOptions} from 'health-codec/local/neon';
const openStream:NeonSessionOptions['openStream']=createNeonNodeStreamFactory({host:'127.0.0.1'});
const health=createHealthApi({eyes:neonDevice({gaze:'gaze'},{origin:'http://127.0.0.1:8080',expectedDeviceId:'phone',openStream})});const eyes=await health.start('eyes',{source:{targetUserId:'user',connectionId:'connection',deviceId:'phone',transport:'neon-network'}}),gaze=await eyes.getGaze();if(gaze.status==='ok'){const t:bigint|undefined=gaze.data.gaze.readings[0].timestampUnixNs;void t;}
const client=createNeonClient({origin:'http://127.0.0.1:8080',expectedDeviceId:'phone'});for await(const state of client.watchStatus({socketFactory:openNeonStatusSocket})){void state;break;}
const sample=await measureNeonTimeOffset({host:'127.0.0.1',port:1234});const value:bigint=sample.offsetNumeratorMs;void value;
