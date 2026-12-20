import {Socket,isIP} from 'node:net';
import {lookup} from 'node:dns/promises';
import {createSocket} from 'node:dgram';
import {NeonError,parseNeonSdp,createNeonRtspInterleavedDecoder} from 'health-codec/local/neon';
const integer=(n,min,max)=>{if(!Number.isSafeInteger(n)||n<min||n>max)throw new NeonError('input');return n;};
/** Owned RTSP control TCP + consecutive even/odd UDP RTP/RTCP pair. No camera decoding,cloud,scanning,credentials or cross-host redirects. */
export function createNeonNodeStreamFactory(options) {
  const o={...options};if(typeof o.host!=='string'||!o.host||o.host.length>255||/[\s/\\?#@]/.test(o.host)||o.localAddress!==undefined&&!isIP(o.localAddress))throw new NeonError('input');if(o.payloadType!==undefined)integer(o.payloadType,0,127);
  const timeout=integer(o.timeoutMs??10000,1,300000),closeTimeout=integer(o.closeTimeoutMs??2000,1,30000),maxPackets=integer(o.maxQueuedPackets??128,1,4096),maxBytes=integer(o.maxQueuedBytes??1024**2,65536,64*1024**2),maxControl=integer(o.maxControlBytes??262144,1024,1024**2);
  return async function open(sensor,signal) {
    if(signal?.aborted)throw new NeonError('aborted');
    if(!sensor||sensor.conn_type!=='DIRECT'||sensor.protocol!=='rtsp'||!sensor.connected||!isIP(sensor.ip)||!Number.isInteger(sensor.port)||sensor.port<1||sensor.port>65535||typeof sensor.params!=='string'||sensor.params.length>4096||/[\r\n\0#]/.test(sensor.params))throw new NeonError('input');
    let resolved;try{resolved=isIP(o.host)?[{address:o.host}]:await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{done();reject(new NeonError('deadline'));},timeout),abort=()=>{done();reject(new NeonError('aborted'));},done=()=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);};signal?.addEventListener('abort',abort,{once:true});lookup(o.host,{all:true}).then(value=>{done();resolve(value);},()=>{done();reject(new NeonError('transport'));});});}catch(e){throw e instanceof NeonError?e:new NeonError('transport');}
    if(signal?.aborted)throw new NeonError('aborted');if(!resolved.some(x=>x.address===sensor.ip))throw new NeonError('ownership');
    const host=sensor.ip,authority=host.includes(':')?`[${host}]`:host,uri=`rtsp://${authority}:${sensor.port}/?${sensor.params}`;
    let closed=false,closing,reason=new NeonError('closed'),pending,cseq=0,session,rtp,rtcp,keepalive,waiting,reading=false,queuedBytes=0,serverPorts;
    const controlParser=createNeonRtspInterleavedDecoder({maxBufferedBytes:maxControl,maxBodyBytes:maxControl}),packets=[],socket=new Socket(),resourceClosures=[new Promise(resolve=>socket.once('close',resolve))];socket.setNoDelay(true);let resolveReady,rejectReady;const ready=new Promise((resolve,reject)=>{resolveReady=resolve;rejectReady=reject;});void ready.catch(()=>{});
    const setupTimer=setTimeout(()=>fail(new NeonError('deadline')),timeout),abort=()=>fail(new NeonError('aborted'));signal?.addEventListener('abort',abort,{once:true});
    function cleanup(error=reason){if(closed)return;closed=true;reason=error;clearTimeout(setupTimer);clearInterval(keepalive);signal?.removeEventListener('abort',abort);rejectReady(error);if(pending){clearTimeout(pending.timer);pending.reject(error);pending=undefined;}if(waiting){waiting.reject(error);waiting=undefined;}packets.length=0;queuedBytes=0;controlParser.close();socket.destroy();for(const udp of [rtp,rtcp]){try{udp?.close();}catch{}}}
    function fail(error){cleanup(error instanceof NeonError?error:new NeonError('transport'));}
    const onData=chunk=>{if(closed)return;try{for(const result of controlParser.push(chunk)){
      if(result.kind!=='response')throw new NeonError('unsupported');
      if(result.raw.length>maxControl)throw new NeonError('capacity');
      if(!pending||!/^\d+$/.test(result.headers.cseq??'')||Number(result.headers.cseq)!==pending.cseq)throw new NeonError('format');
      const request=pending;pending=undefined;clearTimeout(request.timer);
      if(result.status!==200){const error=new NeonError('upstream',result.status);request.reject(error);throw error;}else request.resolve(result);
    }}catch(error){fail(error);}};
    socket.on('data',onData);socket.on('error',()=>fail(new NeonError('transport')));socket.on('close',()=>{if(!closed)fail(new NeonError('closed'));});socket.on('connect',resolveReady);
    function request(method,target=uri,headers={}){if(closed)return Promise.reject(reason);if(pending)return Promise.reject(new NeonError('busy'));
      const sequence=++cseq;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{if(pending?.cseq===sequence){pending=undefined;reject(new NeonError('deadline'));fail(new NeonError('deadline'));}},timeout);pending={cseq:sequence,resolve,reject,timer};const fields={CSeq:String(sequence),...(session?{Session:session}:{}),...headers};socket.write(`${method} ${target} RTSP/1.0\r\n`+Object.entries(fields).map(([k,v])=>`${k}: ${v}\r\n`).join('')+'\r\n',error=>{if(error)fail(new NeonError('transport'));});});
    }
    async function bindUdp(port){const udp=createSocket(host.includes(':')?'udp6':'udp4');await new Promise((resolve,reject)=>{const error=e=>{udp.removeListener('listening',listening);try{udp.close();}catch{}reject(e);},listening=()=>{udp.removeListener('error',error);resourceClosures.push(new Promise(done=>udp.once('close',done)));resolve();};udp.once('error',error);udp.once('listening',listening);udp.bind(port,o.localAddress??(host.includes(':')?'::':'0.0.0.0'));});return udp;}
    const receive=kind=>(bytes,remote)=>{if(closed)return;if(remote.address!==host||serverPorts&&remote.port!==serverPorts[kind==='rtp'?0:1])return;
      const packet={kind,bytes:new Uint8Array(bytes),receivedTimeMs:Date.now()};if(waiting){const next=waiting;waiting=undefined;next.resolve(packet);return;}if(packets.length>=maxPackets||queuedBytes+bytes.length>maxBytes){fail(new NeonError('capacity'));return;}packets.push(packet);queuedBytes+=bytes.length;};
    const targetUri=(value,base)=>{let parsed;try{parsed=new URL(value,base);}catch{throw new NeonError('format');}if(parsed.protocol!=='rtsp:'||parsed.hostname.replace(/^\[|\]$/g,'')!==host||Number(parsed.port||554)!==sensor.port||parsed.username||parsed.password||parsed.hash)throw new NeonError('ownership');return parsed.href;};
    try {
      socket.connect({host,port:sensor.port});await ready;if(closed)throw reason;
      const description=await request('DESCRIBE',uri,{Accept:'application/sdp'});const sdp=new TextDecoder('utf-8',{fatal:true}).decode(description.body),selection=parseNeonSdp(sdp,sensor.sensor,o.payloadType);
      const base=description.headers['content-base']?targetUri(description.headers['content-base'],uri):uri,control=selection.control&&selection.control!=='*'?targetUri(selection.control,base):uri,aggregate=selection.sessionControl&&selection.sessionControl!=='*'?targetUri(selection.sessionControl,base):uri;
      for(let attempts=0;attempts<32;attempts++){if(closed)throw reason;rtp=await bindUdp(0);const port=rtp.address().port;if(port%2||port===65535){rtp.close();rtp=undefined;continue;}try{rtcp=await bindUdp(port+1);break;}catch{rtp.close();rtp=undefined;}}
      if(!rtp||!rtcp)throw new NeonError('transport');if(closed)throw reason;
      for(const [udp,kind]of [[rtp,'rtp'],[rtcp,'rtcp']]){udp.on('error',()=>fail(new NeonError('transport')));udp.on('message',receive(kind));}
      const p=rtp.address().port,result=await request('SETUP',control,{Transport:`RTP/AVP;unicast;client_port=${p}-${p+1}`}),transport=result.headers.transport??'';
      if(!/^RTP\/AVP(?:\/UDP)?(?:;|$)/i.test(transport)||/interleaved|multicast/i.test(transport)||!new RegExp(`(?:^|;)\\s*client_port=${p}-${p+1}(?:;|$)`).test(transport))throw new NeonError('unsupported');
      const ports=/(?:^|;)\s*server_port=(\d+)-(\d+)(?:;|$)/.exec(transport);if(ports){serverPorts=[Number(ports[1]),Number(ports[2])];for(const port of serverPorts)integer(port,1,65535);}
      const sessionHeader=result.headers.session;if(!sessionHeader)throw new NeonError('format');session=sessionHeader.split(';')[0].trim();if(!session||session.length>256||/[\x00-\x20\x7f]/.test(session))throw new NeonError('format');
      await request('PLAY',aggregate,{Range:'npt=0.000-'});clearTimeout(setupTimer);
      const lifetime=/(?:^|;)\s*timeout=(\d+)(?:;|$)/.exec(sessionHeader),keepaliveMs=Math.max(250,Math.min(30000,(lifetime?Number(lifetime[1]):60)*500));
      keepalive=setInterval(()=>{if(!closed&&!pending)void request('OPTIONS',aggregate).catch(fail);},keepaliveMs);keepalive.unref?.();
      return Object.freeze({descriptor:selection.descriptor,get closed(){return closed;},
        async read(){if(reading)throw new NeonError('busy');if(closed)throw reason;reading=true;try{if(packets.length){const p=packets.shift();queuedBytes-=p.bytes.length;return p;}return await new Promise((resolve,reject)=>{waiting={resolve,reject};});}finally{reading=false;}},
        close(){if(closing)return closing;clearInterval(keepalive);signal?.removeEventListener('abort',abort);closing=(async()=>{const started=Date.now();let confirmed=false,timer;try{if(!closed&&!pending){await Promise.race([request('TEARDOWN',aggregate),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new NeonError('deadline')),closeTimeout);})]);confirmed=true;}}catch{}finally{clearTimeout(timer);cleanup();}
          let nativeClosed=false;try{await Promise.race([Promise.all(resourceClosures).then(()=>{nativeClosed=true;}),new Promise(resolve=>{timer=setTimeout(resolve,Math.max(1,closeTimeout-(Date.now()-started)));})]);}finally{clearTimeout(timer);}return{forced:!confirmed||!nativeClosed};})();return closing;}
      });
    }catch(e){cleanup(e instanceof NeonError?e:new NeonError('transport'));for(const udp of [rtp,rtcp]){try{udp?.close();}catch{}}throw e instanceof NeonError?e:new NeonError('transport');}
  };
}
