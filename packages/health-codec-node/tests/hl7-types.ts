import {connectHl7V2,adoptHl7V2Socket,Hl7LinkError,type Hl7DuplexSocket,type Hl7LinkErrorCode} from 'health-codec-node/hl7-v2';
declare const nativeSocket:Hl7DuplexSocket&{siteNativeMethod():number};
const owned=adoptHl7V2Socket(nativeSocket,{security:'plain',parse:{encoding:'iso-8859-1'}});
const native:number=owned.api.socket.siteNativeMethod();void native;
const link=await connectHl7V2({endpoint:{security:'tls',host:'localhost',port:1234,ca:'host-CA'},parse:{encoding:'utf-8'},frameTimeoutMs:30000});
for await(const message of link.messages){const raw:Uint8Array=message.message.raw;const clock:number=message.readTimeMs;void [raw,clock];break;}
const sent=await link.send(new Uint8Array());const status:'written'=sent.status;void status;
const error:Hl7LinkErrorCode=new Hl7LinkError('transport','unknown').code;void error;
// @ts-expect-error TLS identity checks cannot be disabled.
connectHl7V2({endpoint:{security:'tls',host:'localhost',port:1234,rejectUnauthorized:false}});
// @ts-expect-error Plain TCP does not apply TLS credentials.
connectHl7V2({endpoint:{security:'plain',host:'localhost',port:1234,ca:'ignored'}});
// @ts-expect-error No invented patient-aware measurement mapping on a generic clinical link.
link.getHeartRate();
