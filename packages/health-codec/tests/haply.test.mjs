import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeHaplyFrame,decodeHaplyEvent,encodeHaplyCommand,haplyProbe,prepareHaplyHttpRequest,decodeHaplyHttpResponse,haplyHttpOperations} from '../dist/local/haply.js';
import {inventory,update,event,version} from './fixtures/haply.mjs';
const text=p=>JSON.stringify(p),decode=(p,options={})=>decodeHaplyFrame(typeof p==='string'?p:text(p),{kind:'inventory',...options});
const code=expected=>error=>error.code===expected;
test('native full state retains raw text,unknown fields,exact strings and negative zero',()=>{
  const input=text(inventory()).replace('"x":0','"x":-0'),r=decode(' \n'+input+'\t');
  assert.equal(r.raw.text,' \n'+input+'\t');assert.equal(new TextDecoder().decode(r.raw.bytes),r.raw.text);
  assert.ok(Object.is(r.packet.inverse3[0].state.cursor_position.x,-0));
  assert.equal(r.packet.inverse3[0].state.unknown_clock,'18446744073709551615');
  assert.equal(r.raw.packet.future.unicode,'sensor α');assert.equal(r.packet,r.raw.packet);assert.ok(Object.isFrozen(r.packet.inverse3[0].state));
});
test('byte subviews are owned without calling overridden constructors or accessors',()=>{
  const bytes=new TextEncoder().encode('xx'+text(inventory())+'yy'),view=bytes.subarray(2,-2);let called=0;
  Object.defineProperty(view,'constructor',{get(){called++;throw Error('getter');}});
  const r=decodeHaplyFrame(view,{kind:'inventory'});view.fill(0);assert.equal(called,0);assert.equal(r.raw.bytes[0],123);
});
test('explicit inventory/update roles and mandatory identity/state blocks do not infer readiness',()=>{
  assert.equal(decode(update(),{kind:'update'}).kind,'update');assert.throws(()=>decode(update()),code('format'));
  for(const field of ['device_id','state','status']){const p=inventory();delete p.inverse3[0][field];assert.throws(()=>decode(p),code('format'));}
  assert.throws(()=>decode(inventory(),{kind:'automatic'}),code('input'));
});
test('uint32 session identity,duplicate devices and wrong known scalar types reject',()=>{
  for(const session_id of [-1,1.5,4294967296,'7',null])assert.throws(()=>decode({...inventory(),session_id}),code('format'));
  const p=inventory();p.inverse3.push(p.inverse3[0]);assert.throws(()=>decode(p),code('format'));
  const q=inventory();q.inverse3[0].state.cursor_position.x='0';assert.throws(()=>decode(q),code('format'));
  assert.equal(decode({...inventory(),session_id:4294967295}).packet.session_id,4294967295);
});
test('custom wireless translated and raw mirror entries are both retained',()=>{
  const p=inventory(),grip={device_id:'custom',config:{type:'ruko',sub_type:'ruko'},state:{orientation:{w:1,x:0,y:0,z:0}},status:{ready:true}};
  p.wireless_verse_grip=[grip];p.custom_verse_grip=[{...grip,state:{...grip.state,extension_data:Array(12).fill(-1)}}];
  const r=decode(p);assert.equal(r.packet.wireless_verse_grip[0].device_id,'custom');assert.equal(r.packet.custom_verse_grip[0].state.extension_data[0],-1);
  p.custom_verse_grip[0].state.extension_data.pop();assert.throws(()=>decode(p),code('format'));
});
test('monitoring events preserve native global scope and future names without fabricated clocks',()=>{
  const p=event(),r=decodeHaplyEvent(text(p));assert.equal(r.packet.data.original_counter,'18446744073709551615');assert.equal(r.raw.packet.future.retained,true);
  assert.equal(Object.hasOwn(r,'timestamp'),false);p.name='future-event';p.category='future-category';p.level='future-level';assert.equal(decodeHaplyEvent(text(p)).packet.name,'future-event');
  for(const key of ['name','category','level','data','message']){const q=event();delete q[key];assert.throws(()=>decodeHaplyEvent(text(q)),code('format'));}
});
test('malformed UTF8,BOM,duplicate JSON fields and unsafe numeric spellings reject',()=>{
  for(const value of ['{"session_id":7,"session_id":8}','{"session_id":7,"future":9007199254740993}','{"session_id":7,"future":1e309}','\ufeff{}'])assert.throws(()=>decode(value),code('format'));
  assert.throws(()=>decodeHaplyFrame(new Uint8Array([123,0xff,125]),{kind:'inventory'}),code('format'));
});
test('wire,parse-depth,value and validation-work limits are independent',()=>{
  const p=text(inventory());for(const option of [{maxBytes:10},{maxDepth:1},{maxValues:3},{maxValidationSteps:1}])assert.throws(()=>decode(p,option),code('capacity'));
  for(const option of [{maxBytes:0},{maxDepth:129},{maxValues:NaN},{maxValidationSteps:1.5},{other:true}])assert.throws(()=>decode(p,option),code('input'));
});
test('three exact-ID probes encode monitoring only without changing session/device settings',()=>{
  for(const family of ['inverse3','verse_grip','wireless_verse_grip']){
    const p=JSON.parse(new TextDecoder().decode(encodeHaplyCommand(haplyProbe({family,deviceId:'selected'}))));
    assert.deepEqual(Object.keys(p),[family]);assert.deepEqual(p[family],[{device_id:'selected',commands:{[family==='inverse3'?'probe_position':'probe_orientation']:{}}}]);
  }
  for(const deviceId of ['*','a?b',''])assert.throws(()=>haplyProbe({family:'inverse3',deviceId}));
});
test('native command tools retain force,position,joint and transform payloads without conversion',()=>{
  const commands={set_cursor_force:{vector:{x:-0,y:0.25,z:-0.5},execute:false},set_cursor_position:{position:{x:0.1,y:0.2,z:0.3}},set_angular_torques:{torques:{a0:0.1,a1:0.2,a2:0.3}},set_angular_position:{angles:{a0:30,a1:45,a2:60}},set_transform:{transform:{position:{x:1,y:2,z:3}}}};
  const bytes=encodeHaplyCommand({inverse3:[{device_id:'selected',commands}]}),s=new TextDecoder().decode(bytes),p=JSON.parse(s);
  assert.match(s,/"x":-0/);assert.equal(p.inverse3[0].commands.set_angular_position.angles.a2,60);assert.equal(p.inverse3[0].commands.set_cursor_force.execute,false);
});
test('outbound unknown keys reject while inbound unknown source fields survive',()=>{
  for(const p of [{invented:true},{inverse3:[{device_id:'a',commands:{setCursorForce:{}}}]},{inverse3:[{device_id:'a',commands:{set_cursor_force:{vector:{xx:1}}}}]}])assert.throws(()=>encodeHaplyCommand(p),code('format'));
  assert.equal(decode(inventory()).packet.inverse3[0].config.unknown_config.literal,'kept');
});
test('native optional execute flags are present on documented triggers',()=>{
  const p={session:{force_render_full_state:{execute:false},configure:{profile:{name:'synthetic',execute:false}}},inverse3:[{device_id:'a',configure:{preset:{preset:'device_defaults',execute:false}},commands:{probe_position:{execute:false}}}]};
  assert.deepEqual(JSON.parse(new TextDecoder().decode(encodeHaplyCommand(p))),p);
});
test('wireless extension writes have exactly20 integer bytes without clamping',()=>{
  const make=a=>({wireless_verse_grip:[{device_id:'grip',commands:{set_extension_data:{extension_data:a}}}]});
  encodeHaplyCommand(make(Array.from({length:20},(_,i)=>i)));
  for(const a of [Array(19).fill(0),Array(21).fill(0),[256,...Array(19).fill(0)],[-1,...Array(19).fill(0)],[0.5,...Array(19).fill(0)]])assert.throws(()=>encodeHaplyCommand(make(a)),code('format'));
});
test('input objects cannot execute accessors,toJSON,iterators or cyclic trees',()=>{
  let invoked=0;const p={};Object.defineProperty(p,'session',{enumerable:true,get(){invoked++;}});assert.throws(()=>encodeHaplyCommand(p));
  assert.throws(()=>encodeHaplyCommand({toJSON(){invoked++;}}));assert.equal(invoked,0);
  const cycle={};cycle.session=cycle;assert.throws(()=>encodeHaplyCommand(cycle));
  for(const p of [{session:undefined},{session:1n},{session:new Uint8Array([1])},{session:NaN}])assert.throws(()=>encodeHaplyCommand(p));
});
test('command identity duplicates and huge/nonfinite scalars reject before encoding',()=>{
  assert.throws(()=>encodeHaplyCommand({inverse3:[{device_id:'a'},{device_id:'a'}]}),code('format'));
  for(const x of [Infinity,NaN,9007199254740992])assert.throws(()=>encodeHaplyCommand({inverse3:[{device_id:'a',commands:{set_cursor_force:{vector:{x,y:0,z:0}}}}]}));
  assert.throws(()=>encodeHaplyCommand(haplyProbe({family:'inverse3',deviceId:'a'}),{maxBytes:8}),code('capacity'));
});
test('all50 native HTTP operations match independently generated Python request/response vectors',async()=>{
  const {vectors}=JSON.parse(await readFile(new URL('./fixtures/haply-http-reference.json',import.meta.url),'utf8'));
  assert.equal(vectors.length,50);assert.deepEqual(Object.keys(haplyHttpOperations).sort(),vectors.map(v=>v.operation).sort());
  for(const v of vectors){const prepared=prepareHaplyHttpRequest(v.operation,v.input);assert.equal(prepared.method,v.method,v.operation);assert.equal(prepared.path,v.path,v.operation);
    assert.deepEqual(prepared.body===undefined?null:JSON.parse(prepared.body),v.body??null,v.operation);
    const response=decodeHaplyHttpResponse(v.operation,200,text(v.response));assert.equal(response.kind,'success');assert.deepEqual(JSON.parse(response.raw.text),v.response,v.operation);
  }
});
test('HTTP paths,queries,setting hierarchy and native mutation metadata remain explicit',()=>{
  const r=prepareHaplyHttpRequest('getDeviceDamping',{path:{device_type:'inverse3',id_or_index:'ID /?α'},query:{session:'profile:*:0'}});
  assert.equal(r.path,'/inverse3/ID%20%2F%3F%CE%B1/config/filters/damping?session=profile%3A*%3A0');assert.equal(r.mutates,false);
  const setting=prepareHaplyHttpRequest('getSetting',{path:{setting_key:'devices/force_scale'}});assert.equal(setting.path,'/settings/devices/force_scale');
  assert.equal(prepareHaplyHttpRequest('postSerialEnableDeprecated',{body:{enable:true}}).deprecated,true);
  assert.equal(prepareHaplyHttpRequest('devicesPortReset',{path:{port:'COM12'}}).mutates,true);
});
test('HTTP request shapes reject missing selectors,extra fields and traversal without inserting defaults',()=>{
  for(const p of [{path:{device_type:'inverse3',id_or_index:'a'}},{path:{device_type:'inverse3',id_or_index:'a'},query:{session:'7',retarget:'x'}}])assert.throws(()=>prepareHaplyHttpRequest('getDeviceDamping',p),code('format'));
  assert.throws(()=>prepareHaplyHttpRequest('getSetting',{path:{setting_key:'a/../b'}}),code('input'));
  assert.throws(()=>prepareHaplyHttpRequest('__proto__',{}),code('unsupported'));
  assert.throws(()=>prepareHaplyHttpRequest('updateSetting',{path:{setting_key:'devices/force_scale'},body:false}),code('format'));
  assert.deepEqual(prepareHaplyHttpRequest('getVersion',{}),{operation:'getVersion',method:'GET',path:'/version',mutates:false,deprecated:false});
});
test('HTTP status is distinct from native ok and source errors remain raw',()=>{
  const r=decodeHaplyHttpResponse('devicesPortReset',200,'{"ok":false,"error":"native result","future":7}');assert.equal(r.kind,'success');assert.equal(r.packet.ok,false);assert.equal(r.raw.packet.future,7);
  const e=decodeHaplyHttpResponse('getVersion',503,'{"ok":false,"error":"synthetic unavailable","details":{"retained":true}}');assert.equal(e.kind,'http-error');assert.equal(e.raw.packet.details.retained,true);
  assert.throws(()=>decodeHaplyHttpResponse('getVersion',503,'{"ok":true,"error":"wrong"}'),code('format'));
  assert.throws(()=>decodeHaplyHttpResponse('getVersion',201,text(version())),code('unsupported'));
});
test('required HTTP output fields and known native response types validate',()=>{
  assert.equal(decodeHaplyHttpResponse('getVersion',200,text(version())).packet.project_version,'3.5.0');
  const v=version();delete v.git_hash;assert.throws(()=>decodeHaplyHttpResponse('getVersion',200,text(v)),code('format'));
  assert.throws(()=>decodeHaplyHttpResponse('getVersion',200,text({...version(),project_version:3.5})),code('format'));
});
