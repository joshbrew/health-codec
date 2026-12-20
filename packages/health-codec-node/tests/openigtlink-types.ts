import {connectOpenIgtLink,type OpenIgtTcpConnection} from 'health-codec-node/openigtlink';
const link:OpenIgtTcpConnection=await connectOpenIgtLink({host:'127.0.0.1',port:18944,maxBodyBytes:64*1024**2});
for await(const {message,readTimeMs} of link.messages){const time:number=readTimeMs;void time;if(message.kind==='image'){const bytes:Uint8Array=message.pixelBytes;void bytes;}break;}
const rawPort=link.api.port;await rawPort.write(new Uint8Array());const result=await link.close();const forced:boolean=result.forced;void forced;
// @ts-expect-error No modality inference or scanner control is added to the managed read-only connection.
link.startMri();
