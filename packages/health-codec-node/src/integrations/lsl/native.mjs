import {loadNodeBackend} from '../../backends/load.mjs';
let koffi;
import { createSource } from 'health-codec';
import { validateBridgeBatch } from 'health-codec/bridges';
import { libraryPath,defaults,integer,text } from '../../limits.mjs';
const formats = { float32:[1,'f',Float32Array,'float'],double64:[2,'d',Float64Array,'double'],string:[3,'buf',Array,null],int32:[4,'i',Int32Array,'int32_t'],int16:[5,'s',Int16Array,'int16_t'],int8:[6,'c',Int8Array,'int8_t'],int64:[7,'l',BigInt64Array,'int64_t'] };
const utf8 = new TextDecoder('utf-8',{fatal:true});
function pointer(buffer,index) { const p=buffer.readBigUInt64LE(index*8); return p===0n ? null : p; }
function xpathLiteral(value) {
  if (!value.includes("'")) return "'" + value + "'";
  if (!value.includes('"')) return '"' + value + '"';
  return 'concat(' + value.split("'").map(part => "'" + part + "'").join(',"\'",') + ')';
}
/** This module is loaded only in the isolated native host, never the gateway/UI process. */
export function loadLsl(path) {
  koffi??=loadNodeBackend('native-ffi');
  if(koffi.sizeof('void *')!==8) throw new Error('Native LSL bridge currently requires a 64-bit Node host');
  const lib=koffi.load(libraryPath(path)), api={};
  const signatures = {
    version:'int lsl_library_version()',clock:'double lsl_local_clock()',
    resolveAll:'int lsl_resolve_all(void *buffer, uint32_t capacity, double wait)',
    resolvePredicate:'int lsl_resolve_bypred(void *buffer, uint32_t capacity, const char *predicate, int minimum, double timeout)',
    destroyInfo:'void lsl_destroy_streaminfo(void *info)',
    getName:'const char *lsl_get_name(void *info)',getType:'const char *lsl_get_type(void *info)',getUid:'const char *lsl_get_uid(void *info)',getSourceId:'const char *lsl_get_source_id(void *info)',
    getCount:'int lsl_get_channel_count(void *info)',getRate:'double lsl_get_nominal_srate(void *info)',getFormat:'int lsl_get_channel_format(void *info)',
    createInlet:'void *lsl_create_inlet_ex(void *info, int capacity, int chunk, int recover, int flags)',destroyInlet:'void lsl_destroy_inlet(void *inlet)',
    open:'void lsl_open_stream(void *inlet, double timeout, void *error)',fullInfo:'void *lsl_get_fullinfo(void *inlet, double timeout, void *error)',
    available:'uint32_t lsl_samples_available(void *inlet)',correction:'double lsl_time_correction_ex(void *inlet, void *remote, void *uncertainty, double timeout, void *error)',
    getDesc:'void *lsl_get_desc(void *info)',getXml:'void *lsl_get_xml(void *info)',child:'void *lsl_child(void *node, const char *name)',next:'void *lsl_next_sibling_n(void *node, const char *name)',value:'const char *lsl_child_value_n(void *node, const char *name)',
    createInfo:'void *lsl_create_streaminfo(const char *name, const char *type, int channels, double rate, int format, const char *sourceId)',
    append:'void *lsl_append_child(void *node, const char *name)',appendValue:'void *lsl_append_child_value(void *node, const char *name, const char *value)',
    createOutlet:'void *lsl_create_outlet_ex(void *info, int chunk, int capacity, int flags)',destroyOutlet:'void lsl_destroy_outlet(void *outlet)',
    consumers:'int lsl_have_consumers(void *outlet)',freeString:'void lsl_destroy_string(void *value)'
  };
  for(const [key,signature] of Object.entries(signatures)) api[key]=lib.func(signature);
  function check(code) { if(code!==0) throw Object.assign(new Error(`liblsl native error ${code}`),{code:`LSL_${code}`}); }
  function descriptor(info,full=false) {
    const channelCount=integer(api.getCount(info),1,256,'LSL channels'), sampleRateHz=api.getRate(info), name=text(api.getName(info),'LSL name');
    if(!Number.isFinite(sampleRateHz) || sampleRateHz<0 || sampleRateHz>1e7) throw new Error('Invalid LSL nominal rate');
    const format=Object.keys(formats).find(key=>formats[key][0]===api.getFormat(info)); if(!format) throw new Error('Unsupported LSL format');
    const uid=text(api.getUid(info),'LSL uid'), sourceId=api.getSourceId(info), type=api.getType(info);
    const channels=[];
    const root=full ? api.getDesc(info) : null, group=root ? api.child(root,'channels') : null;
    let node=group ? api.child(group,'channel') : null;
    for(let i=0;i<channelCount;i++) {
      // Publishers such as explorepy use name rather than label. Explicit label wins; original XML remains untouched.
      const label=node ? api.value(node,'label') || api.value(node,'name') : '', unit=node ? api.value(node,'unit') : '';
      if(label.length>1024 || unit.length>1024) throw new Error('LSL channel metadata budget exceeded');
      channels.push({key:`channel:${i}`,label:label||`Channel ${i+1}`,unit:unit||'unknown'}); if(node) node=api.next(node,'channel');
    }
    return {id:uid,kind:'lsl',name,sampleRateHz,clockId:`lsl-source:${uid}`,channels,metadata:{uid,sourceId,type,format,libraryVersion:api.version()}};
  }
  function resolve(options) {
    const capacity=integer(options.maxResults??32,1,64,'maxResults'), duration=integer(options.resolveTimeoutMs??1000,1,5000,'resolveTimeoutMs')/1000;
    const buffer=Buffer.alloc(capacity*8); let count;
    if(options.selector) {
      const {property,value}=options.selector; if(!['uid','source_id','name','type'].includes(property)) throw new Error('Select an exact LSL uid, source_id, name or type');
      text(value,'selector value');
      // Only UID is unique. Collect the full bounded discovery window for other selectors.
      count=api.resolvePredicate(buffer,capacity,property+'='+xpathLiteral(value),property==='uid'?1:0,duration);
    } else count=api.resolveAll(buffer,capacity,duration);
    if(count<0) check(count); integer(count,0,capacity,'resolved stream count');
    return Array.from({length:count},(_,i)=>pointer(buffer,i));
  }
  return {api,lib,check,descriptor,resolve};
}
export function resolveLsl(options) {
  const binding=loadLsl(options.libraryPath), infos=binding.resolve(options);
  try { return infos.map(info=>binding.descriptor(info)); } finally { infos.forEach(info=>binding.api.destroyInfo(info)); }
}
export function openLsl(options) {
  const limits=defaults(options), binding=loadLsl(options.libraryPath), {api,lib,check}=binding, source=createSource(options.source);
  if(!options.selector) throw new Error('An explicit LSL selector is required');
  const infos=binding.resolve({...options,maxResults:64}); let inlet,descriptor, sequence=0;
  const error=new Int32Array(1);
  try {
    if(infos.length!==1) throw new Error(`LSL selection is ${infos.length ? 'ambiguous' : 'unavailable'}; select its unique uid`);
    inlet=api.createInlet(infos[0],limits.capacitySamples,limits.batchSamples,0,1); if(!inlet) throw new Error('LSL inlet creation failed');
    api.open(inlet,Math.min(limits.timeoutMs/1000,5),error); check(error[0]);
    const full=api.fullInfo(inlet,Math.min(limits.timeoutMs/1000,5),error); check(error[0]); if(!full) throw new Error('LSL full metadata unavailable');
    try {
      descriptor=binding.descriptor(full,true);
      if(options.includeXml) {
        const xml=api.getXml(full);if(!xml)throw new Error('LSL XML metadata unavailable');
        try {const value=koffi.decode.string(xml);if(Buffer.byteLength(value,'utf8')>32768)throw new Error('LSL XML metadata budget exceeded');descriptor.metadata.xml=value;}
        finally {api.freeString(xml);}
      }
    } finally { api.destroyInfo(full); }
  } catch(e) { if(inlet) api.destroyInlet(inlet); throw e; }
  finally { infos.forEach(info=>api.destroyInfo(info)); }
  const fmt=formats[descriptor.metadata.format], channelCount=descriptor.channels.length;
  if(channelCount*limits.batchSamples>65536) { api.destroyInlet(inlet); throw new Error('LSL batch channel-value budget exceeded'); }
  const times=new Float64Array(limits.batchSamples), total=channelCount*limits.batchSamples;
  const raw=fmt[0]===3 ? Buffer.alloc(total*8) : new fmt[2](total), lengths=new Uint32Array(total);
  const planar=fmt[0]===3 ? null : new fmt[2](total);
  const pull=fmt[0]===3 ? lib.func('unsigned long lsl_pull_chunk_buf(void *inlet, void *data, void *lengths, void *times, unsigned long dataSize, unsigned long timeSize, double timeout, void *error)') : lib.func(`unsigned long lsl_pull_chunk_${fmt[1]}(void *inlet, void *data, void *times, unsigned long dataSize, unsigned long timeSize, double timeout, void *error)`);
  let closed=false;
  return {
    descriptors:[descriptor],
    read() {
      if(closed) throw new Error('LSL inlet closed'); error[0]=0;
      const before=api.available(inlet);
      const count=Number(fmt[0]===3 ? pull(inlet,raw,lengths,times,total,times.length,0,error) : pull(inlet,raw,times,total,times.length,0,error));
      const allocated=fmt[0]===3 ? Array.from({length:total},(_,i)=>pointer(raw,i)).filter(p=>p!==null) : [];
      try {
        check(error[0]); integer(count,0,total,'LSL returned values'); if(count%channelCount) throw new Error('Partial LSL sample'); if(!count) return null;
        const samples=count/channelCount, channels=descriptor.channels.map((c,index)=>({...c,values:fmt[0]===3 ? new Array(samples) : planar.subarray(index*samples,(index+1)*samples)})); let stringBytes=0;
        for(let n=0;n<samples;n++) for(let c=0;c<channelCount;c++) {
          const i=n*channelCount+c;
          if(fmt[0]===3) {
            const length=integer(lengths[i],0,1048576,'LSL string bytes'); stringBytes+=length; if(stringBytes>1048576) throw new Error('LSL string batch budget exceeded');
            const ptr=pointer(raw,i); if(length && !ptr) throw new Error('Missing LSL string allocation');
            const bytes=length ? koffi.view(ptr,length) : new ArrayBuffer(0); channels[c].values[n]=utf8.decode(new Uint8Array(bytes));
          } else channels[c].values[n]=raw[i];
        }
        const bufferedSamples=api.available(inlet);
        return {source,streamId:descriptor.id,sequence:sequence++,sampleRateHz:descriptor.sampleRateHz,clockId:descriptor.clockId,timestamps:times.subarray(0,samples),channels,native:{bufferedSamples,capacitySamples:limits.capacitySamples,atCapacity:before>=limits.capacitySamples,droppedSamples:null}};
      } finally { allocated.forEach(ptr=>api.freeString(ptr)); if(fmt[0]===3) raw.fill(0); }
    },
    clockCorrection() {
      const remote=new Float64Array(1),uncertainty=new Float64Array(1); error[0]=0;
      const offsetSeconds=api.correction(inlet,remote,uncertainty,2,error); check(error[0]);
      return {offsetSeconds,remoteTimeSeconds:remote[0],uncertaintySeconds:uncertainty[0],localTimeSeconds:api.clock(),sourceClockId:descriptor.clockId,localClockId:`lsl-local:${options.sessionId}`};
    },
    close() { if(!closed) { closed=true; api.destroyInlet(inlet); } }
  };
}
export function openLslOutlet(options) {
  const limits=defaults(options), {api,lib,check}=loadLsl(options.libraryPath), config=options.outlet;
  const fmt=formats[config?.format]; if(!fmt) throw new Error('Invalid LSL outlet format');
  text(config.name,'outlet name'); text(config.type,'outlet type'); text(config.sourceId,'outlet sourceId');
  const channels=config.channels; integer(channels?.length,1,256,'outlet channels');
  if(!Number.isFinite(config.sampleRateHz) || config.sampleRateHz<0 || config.sampleRateHz>1e7) throw new Error('Invalid LSL outlet rate');
  const keys=new Set(); for(const c of channels) { text(c.key,'channel key'); text(c.unit,'channel unit'); if(c.label!==undefined)text(c.label,'channel label'); if(keys.has(c.key)) throw new Error('Duplicate outlet channel'); keys.add(c.key); }
  const info=api.createInfo(config.name,config.type,channels.length,config.sampleRateHz,fmt[0],config.sourceId); if(!info) throw new Error('LSL stream info creation failed');
  let outlet;
  try {
    const root=api.append(api.getDesc(info),'channels');
    for(const c of channels) { const ch=api.append(root,'channel'); api.appendValue(ch,'label',c.label??c.key); api.appendValue(ch,'unit',c.unit); }
    outlet=api.createOutlet(info,0,limits.capacitySamples,1); if(!outlet) throw new Error('LSL outlet creation failed');
  } finally { api.destroyInfo(info); }
  const descriptor={id:`outlet:${config.sourceId}`,kind:'lsl',name:config.name,sampleRateHz:config.sampleRateHz,clockId:`lsl-local:${options.sessionId}`,channels,metadata:{format:config.format,sourceId:config.sourceId}};
  const push=fmt[0]===3 ? lib.func('int lsl_push_chunk_buftn(void *outlet, void *data, void *lengths, unsigned long count, void *times)') : lib.func(`int lsl_push_chunk_${fmt[1]}tn(void *outlet, void *data, unsigned long count, void *times)`);
  let closed=false,multiplex;
  return {descriptors:[descriptor],clock:()=>api.clock(),hasConsumers:()=>Boolean(api.consumers(outlet)),
    push(batch) {
      if(closed) throw new Error('LSL outlet closed'); validateBridgeBatch(batch);
      if(batch.timestamps.some(t=>t<=0))throw new Error('Provide explicit positive LSL timestamps; zero/deduced stamps are not implicit');
      if(batch.clockId!==descriptor.clockId || batch.channels.length!==channels.length || batch.sampleRateHz!==config.sampleRateHz) throw new Error('Outlet clock/rate/channel mismatch');
      for(let c=0;c<channels.length;c++) if(batch.channels[c].key!==channels[c].key || batch.channels[c].unit!==channels[c].unit || (fmt[0]===3 ? !Array.isArray(batch.channels[c].values) : !(batch.channels[c].values instanceof fmt[2]))) throw new Error('Outlet format/channel mismatch');
      const count=batch.timestamps.length*channels.length;
      if(fmt[0]===3) {
        const buffers=[],lengths=new Uint32Array(count); let bytes=0;
        for(let i=0;i<batch.timestamps.length;i++) for(let c=0;c<channels.length;c++) { const b=Buffer.from(batch.channels[c].values[i],'utf8'); bytes+=b.length; if(bytes>1048576) throw new Error('Outlet string budget exceeded'); buffers.push(b); lengths[buffers.length-1]=b.length; }
        // Buffer pointers stay strongly referenced until this synchronous call returns.
        const pointers=Buffer.alloc(count*8); buffers.forEach((b,i)=>pointers.writeBigUInt64LE(koffi.address(b),i*8));
        check(push(outlet,pointers,lengths,count,batch.timestamps));
      } else { if(!multiplex || multiplex.length<count)multiplex=new fmt[2](count); for(let i=0;i<batch.timestamps.length;i++) for(let c=0;c<channels.length;c++) multiplex[i*channels.length+c]=batch.channels[c].values[i]; check(push(outlet,multiplex,count,batch.timestamps)); }
      return {samples:batch.timestamps.length};
    },
    close() { if(!closed) { closed=true; api.destroyOutlet(outlet); } }
  };
}
