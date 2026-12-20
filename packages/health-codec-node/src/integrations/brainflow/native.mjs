import {loadNodeBackend} from '../../backends/load.mjs';
import {bindBrainFlowMetadata} from './abi.mjs';
import { createSource } from 'health-codec';
import { libraryPath,defaults,integer,text } from '../../limits.mjs';
const stringParams=['serial_port','mac_address','ip_address','ip_address_aux','ip_address_anc','other_info','serial_number','file','file_aux','file_anc'];
const numberParams={ip_port:0,ip_port_aux:0,ip_port_anc:0,ip_protocol:0,timeout:5,master_board:-100};
export function brainFlowParams(input={}) {
  if(!input || typeof input!=='object' || Array.isArray(input)) throw new Error('BrainFlow params must be a plain object');
  const params=Object.fromEntries(stringParams.map(k=>[k,''])); Object.assign(params,numberParams);
  for(const [key,value] of Object.entries(input)) {
    if(stringParams.includes(key)) { if(typeof value!=='string' || value.length>4096 || value.includes('\0')) throw new Error(`Invalid BrainFlow ${key}`); }
    else if(Object.hasOwn(numberParams,key)) integer(value,key==='master_board' ? -100 : 0,key==='timeout' ? 60 : 65535,key);
    else throw new Error(`Unknown native BrainFlow parameter: ${key}`);
    params[key]=value;
  }
  const json=JSON.stringify(params); if(json.length>16384) throw new Error('BrainFlow params budget exceeded'); return json;
}
/** New bounded native ABI adapter; no BrainFlow JS wrapper, lodash or old device decoder in runtime. */
export function openBrainFlow(options) {
  const limits=defaults(options), path=libraryPath(options.libraryPath), boardId=integer(options.boardId,-100,65535,'boardId'), params=brainFlowParams(options.params), source=createSource(options.source);
  const presets=options.presets??[0]; if(!Array.isArray(presets) || !presets.length || presets.length>3 || new Set(presets).size!==presets.length) throw new Error('Select 1..3 distinct BrainFlow presets'); presets.forEach(p=>integer(p,0,2,'preset'));
  const koffi=loadNodeBackend('native-ffi'),lib=koffi.load(path), api={};
  const signatures={
    prepared:'int is_prepared(void *result, int boardId, const char *params)',prepare:'int prepare_session(int boardId, const char *params)',
    start:'int start_stream(int samples, const char *streamer, int boardId, const char *params)',stop:'int stop_stream(int boardId, const char *params)',release:'int release_session(int boardId, const char *params)',
    count:'int get_board_data_count(int preset, void *result, int boardId, const char *params)',read:'int get_board_data(int count, int preset, void *values, int boardId, const char *params)',
    marker:'int insert_marker(double value, int preset, int boardId, const char *params)',log:'int set_log_level_board_controller(int level)'
  };
  for(const [key,signature] of Object.entries(signatures)) api[key]=lib.func(signature);
  const metadata=bindBrainFlowMetadata(lib,{minimumLibraryVersion:options.minimumLibraryVersion});
  function check(code) { if(code!==0) throw Object.assign(new Error(`BrainFlow native error ${code}`),{code:`BRAINFLOW_${code}`}); }
  const result=new Int32Array(1), length=new Int32Array(1), json=Buffer.alloc(65536); let owned=false,started=false,closed=false;
  const states=new Map();
  function close() {
    if(closed) return; closed=true; const errors=[];
    if(started) { const code=api.stop(boardId,params); if(code) errors.push(code); started=false; }
    if(owned) { const code=api.release(boardId,params); if(code) errors.push(code); owned=false; }
    if(errors.length) throw new Error(`BrainFlow cleanup errors: ${errors.join(',')}`);
  }
  try {
    check(api.log(6)); // OFF, scoped to this isolated native process.
    check(api.prepared(result,boardId,params)); if(result[0]) throw new Error('BrainFlow session already prepared; ownership rejected');
    const metadataBoard=boardId<0 && boardId!==-1 ? integer(options.params?.master_board,-99,65535,'master_board') : boardId;
    const libraryVersion=metadata.libraryVersion;
    for(const preset of presets) {
      length[0]=0; check(metadata.describe(metadataBoard,preset,json,length)); integer(length[0],2,65535,'BrainFlow descriptor bytes');
      const description=JSON.parse(json.toString('utf8',0,length[0]));
      const rows=integer(description.num_rows,1,256,'BrainFlow rows'), rate=integer(description.sampling_rate,1,1000000,'BrainFlow rate'), timestampRow=integer(description.timestamp_channel,0,rows-1,'timestamp row');
      if(rows*limits.batchSamples>65536) throw new Error('BrainFlow batch channel-value budget exceeded');
      const channels=Array.from({length:rows},(_,row)=>({key:`row:${row}`,label:`Row ${row}`,unit:'unknown'}));
      const custom=options.channels?.[preset]??{};
      for(const [rawRow,definition] of Object.entries(custom)) { const row=integer(Number(rawRow),0,rows-1,'channel row'); text(definition.unit,'channel unit');if(definition.label!==undefined)text(definition.label,'channel label'); channels[row]={key:`row:${row}`,unit:definition.unit,label:definition.label??`Row ${row}`}; }
      const descriptor={id:`brainflow:${preset}`,kind:'brainflow',name:description.name??`BrainFlow ${boardId}`,sampleRateHz:rate,clockId:`brainflow-unix:${options.sessionId}`,channels,metadata:{boardId,metadataBoard,preset,timestampRow,libraryVersion,description}};
      states.set(preset,{descriptor,rows,timestampRow,sequence:0,raw:new Float64Array(rows*limits.batchSamples)});
    }
    check(api.prepare(boardId,params)); owned=true;
    // Since5.22 the session can report a configured rate that differs from its static board description.
    // The ABI returns an integer nominal rate; preserve that limitation and the original static descriptor.
    if(metadata.sessionRate)for(const [preset,state]of states){const reported=new Int32Array(1);check(metadata.sessionRate(preset,reported,boardId,params));integer(reported[0],1,1000000,'BrainFlow session rate');const descriptorHz=state.descriptor.sampleRateHz;state.descriptor.sampleRateHz=reported[0];state.descriptor.metadata.samplingRate={source:'native-session-integer',reportedHz:reported[0],descriptorHz};}
    check(api.start(limits.capacitySamples,'',boardId,params)); started=true;
  } catch(error) { try { close(); } catch {} throw error; }
  return {descriptors:[...states.values()].map(s=>s.descriptor),
    read(preset=presets[0]) {
      if(closed) throw new Error('BrainFlow session closed'); const state=states.get(preset); if(!state) throw new Error('Unselected BrainFlow preset');
      result[0]=0; check(api.count(preset,result,boardId,params)); const available=integer(result[0],0,limits.capacitySamples,'BrainFlow buffered samples');
      const count=Math.min(available,limits.batchSamples); if(!count) return null;
      check(api.read(count,preset,state.raw,boardId,params));
      // Native API returns channel-major data with stride equal to this request's count.
      // Views are encoded into an owned pipe frame before the next request reuses this buffer.
      const channels=state.descriptor.channels.map((c,row)=>({...c,values:state.raw.subarray(row*count,(row+1)*count)}));
      return {source,streamId:state.descriptor.id,sequence:state.sequence++,sampleRateHz:state.descriptor.sampleRateHz,clockId:state.descriptor.clockId,timestamps:channels[state.timestampRow].values,channels,native:{bufferedSamples:available-count,capacitySamples:limits.capacitySamples,atCapacity:available>=limits.capacitySamples,droppedSamples:null}};
    },
    insertMarker(value,preset=presets[0]) { if(!Number.isFinite(value) || value===0 || !states.has(preset)) throw new Error('Select a preset and finite nonzero BrainFlow marker'); check(api.marker(value,preset,boardId,params)); return {inserted:true}; },
    close
  };
}
