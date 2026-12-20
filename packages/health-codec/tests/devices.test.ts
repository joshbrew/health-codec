import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deviceProfiles, decodeAds131m08, decodeFreeEeg, decodeMax3010x, decodeMpu6050, decodeEnvironment, decodeCognixion, decodeBlueberry, decodeText, decodeNrf5x, decodeCyton, createDaisyPairer, createGanglionDecoder, decodeMuse, encodeMuseCommand, decodePeanut, createDeviceStream, encodeEspruinoCommand, type DevicePacket } from '../src/local/devices/index.js';
import { createDeviceWorkerRuntime } from '../src/local/devices/worker-runtime.js';
import { createMuseControlDecoder, deviceReadingToSignalBlock } from '../src/local/devices/index.js';
const input = (n: number) => new DataView(new ArrayBuffer(n));
function signed24(v: DataView, at: number, value: number) { const n = value & 0xffffff; v.setUint8(at, n >> 16); v.setUint16(at + 1, n & 65535); }
function padded(v: DataView) { const data = new Uint8Array(v.byteLength + 14).fill(0xee); data.set(new Uint8Array(v.buffer, v.byteOffset, v.byteLength), 7); return new DataView(data.buffer, 7, v.byteLength); }
test('ADS nine samples preserve signed endpoints, zero, counters, status and sliced views', () => {
  const v = input(227); signed24(v, 0, -8388608); signed24(v, 3, 8388607); v.setUint8(24, 255); v.setUint8(225, 99);
  const p = decodeAds131m08(padded(v))[0]; assert.equal(p.samples!.eeg1[0], -8388608); assert.equal(p.samples!.eeg2[0], 8388607); assert.equal(p.samples!.eeg1[8], 0); assert.equal(p.counter, 255); assert.deepEqual(p.metadata.status, Uint8Array.of(99, 0));
  assert.equal(decodeAds131m08(v, { singleEnded: true })[0].samples!.eeg1[0], 0); assert.throws(() => decodeAds131m08(input(224)));
});
for (const channels of [16, 32, 128] as const) test(`FreeEEG${channels} all channels, negative IMU, final channel and sliced input`, () => {
  const v = input(1 + channels * 3 + 12); v.setUint8(0, 254); signed24(v, 1 + (channels - 1) * 3, -1); v.setInt16(1 + channels * 3, -32768);
  const p = decodeFreeEeg(padded(v), channels)[0]; assert.equal(Object.keys(p.samples!).length, channels + 6); assert.equal(p.samples![`eeg${channels}`][0], -1); assert.equal(p.samples!.ax[0], -32768); assert.equal(p.counter, 254); assert.throws(() => decodeFreeEeg(input(v.byteLength - 1), channels));
});
test('Cognixion variable records retain valid zero final bytes and every status/counter', () => {
  const v = input(52); v.setUint8(0, 7); v.setUint8(26, 8); signed24(v, 27, -1); v.setUint8(51, 12);
  const p = decodeCognixion(padded(v))[0]; assert.equal(p.samples!.eeg8.length, 2); assert.equal(p.samples!.eeg8[0], 0); assert.equal(p.samples!.eeg1[1], 16777215); assert.equal(decodeCognixion(v, { cognixionSigned: true })[0].samples!.eeg1[1], -1); assert.deepEqual(p.metadata.status, Uint8Array.of(0, 12)); assert.throws(() => decodeCognixion(input(27)));
});
test('MAX3010x explicit layouts, mask and signed die temperature', () => {
  const v = input(195); signed24(v, 1, 0xffffff); signed24(v, 4, 10); signed24(v, 7, 11); signed24(v, 10, 12); v.setInt8(193, -2); v.setUint8(194, 8);
  const standard = decodeMax3010x(padded(v))[0]; assert.equal(standard.samples!.red[0], 16777215); assert.equal(standard.samples!.infrared[0], 10); assert.equal(standard.metadata.dieTemperatureC, -1.5);
  const legacy = decodeMax3010x(v, { max3010xLayout: 'legacy-alternating-pairs', adcBits: 18 })[0]; assert.equal(legacy.samples!.infrared[0], 262143); assert.equal(legacy.samples!.infrared[1], 10); assert.equal(legacy.samples!.red[0], 11); assert.equal(legacy.samples!.red[1], 12);
});
test('MPU6050 all 20 frames retain raw range-dependent axes and temperature', () => {
  const v = input(243); v.setInt16(1, -32768); v.setInt16(239, 32767); v.setInt16(241, -123);
  const p = decodeMpu6050(padded(v))[0]; assert.equal(p.samples!.ax[0], -32768); assert.equal(p.samples!.gz[19], 32767); assert.equal(p.metadata.temperatureRaw, -123);
});
for (const length of [50, 74]) test(`Environment ${length} bytes preserves decimal zero and unknown width`, () => {
  const v = input(length); v.setInt32(2, 20, true); v.setInt32(10, 101, true);
  const raw = decodeEnvironment(padded(v))[0]; assert.equal(raw.samples!.temperatureInteger[0], 20); assert.equal(raw.samples!.temperatureFraction[0], 0); assert.equal(raw.samples!.temperature, undefined);
  const converted = decodeEnvironment(v, { environmentDecimals: { temperature: 2, pressure: 2, humidity: 2, pressureIntegerFactor: 10 } })[0]; assert.equal(converted.samples!.temperature[0], 20); assert.equal(converted.samples!.pressure[0], 1010); assert.equal(converted.samples!.humidity?.length, length === 74 ? 3 : undefined);
});
test('nRF routing keeps second EEG bank disjoint and unknown route raw', () => {
  const v = new Uint8Array(227); v[0] = 3; const p = decodeNrf5x(v)[0]; assert.equal(Object.keys(p.samples!)[0], 'eeg9'); assert.equal(Object.keys(p.samples!)[7], 'eeg16'); assert.equal(decodeNrf5x(Uint8Array.of(99, 4, 2))[0].kind, 'unknown');
});
test('Blueberry zero denominator is explicit and long/short streams do not collide', () => {
  const v = input(14); v.setInt32(2, 12); v.setInt32(6, 2); v.setInt32(10, 4); const p = decodeBlueberry(padded(v), 'blueberry2-long')[0]; assert.equal(p.metadata.ratio, 4); assert.equal(p.stream, 'blueberry2-long'); assert.equal(decodeBlueberry(input(14))[0].metadata.ratio, null);
});
test('HEG full/short fields, Statechanger locations, Arduino delimiters and non-data logs', () => {
  const b = (s: string) => new TextEncoder().encode(s);
  const full = decodeText(b('123|0|2|3|4|5'), 'hegduino')[0]; assert.deepEqual(full.deviceTime, { value: 123, unit: 'firmware-native' }); assert.equal(full.samples!.red[0], 0); assert.equal(full.samples!.temperature[0], 5);
  assert.equal(decodeText(b('1|2|3'), 'hegduino')[0].samples!.red[0], 1);
  const state = decodeText(b('0|1|2|3|4|5|6|7|8|9'), 'statechanger')[0]; assert.equal(state.samples!['right.heg'][0], 9); assert.equal(decodeText(b('0|1|2|3|4'), 'statechanger')[0].kind, 'log');
  for (const sep of [',', '|', '\t']) assert.equal(decodeText(b([1,2,3,4,5,6,7,8].join(sep)), 'arduino-ads')[0].samples!.eeg8[0], 8);
  assert.equal(decodeText(b('crash: reboot'), 'hegduino')[0].text, 'crash: reboot'); assert.equal(decodeText(b('1||3'), 'hegduino')[0].kind, 'log');
});
function cyton(counter: number) { const v = input(33); v.setUint8(0, 0xa0); v.setUint8(1, counter); v.setUint8(32, 0xc0); signed24(v, 2, counter); return v; }
test('Cyton packet types, raw zeros, signed ADC, and explicit board clock', () => {
  const v = cyton(1); signed24(v, 2, -1); assert.equal(decodeCyton(padded(v))[0].samples!.eeg1[0], -1); assert.equal(decodeCyton(v)[0].samples!.az[0], 0);
  v.setUint8(32, 0xc4); v.setUint32(28, 4294967295); assert.equal(decodeCyton(v)[0].deviceTime!.value, 4294967295); assert.equal(decodeCyton(v)[0].samples!.ax, undefined);
});
test('Daisy pairs adjacent odd/even banks without overlap or filling missing banks', () => {
  const pairer = createDaisyPairer(); assert.equal(pairer.push(decodeCyton(cyton(1), true)[0]), undefined); const paired = pairer.push(decodeCyton(cyton(2), true)[0])!;
  assert.equal(Object.keys(paired.samples!).length, 16); assert.equal(paired.samples!.eeg1[0], 1); assert.equal(paired.samples!.eeg9[0], 2); assert.deepEqual(paired.metadata.bankCounters, [1, 2]);
  pairer.push(decodeCyton(cyton(3), true)[0]); assert.equal(pairer.push(decodeCyton(cyton(6), true)[0]), undefined);
  pairer.push(decodeCyton(cyton(255), true)[0]); assert.equal(pairer.push(decodeCyton(cyton(0), true)[0])!.samples!.eeg9[0], 0);
});
function packed(id: number, width: number, values: number[]) {
  const b = new Uint8Array(20); b[0] = id;
  values.forEach((n, i) => { const value = n < 0 ? n + 2 ** width : n; for (let bit = 0; bit < width; bit++) { const offset = i * width + bit; if (Math.floor(value / 2 ** (width - bit - 1)) % 2) b[1 + (offset >> 3)] |= 1 << (7 - offset % 8); } }); return b;
}
for (const width of [18, 19]) test(`Ganglion legacy ${width} deltas, missing reference and lost packet resync`, () => {
  const decoder = createGanglionDecoder({ ganglionMode: 'legacy-delta' }), id = width === 18 ? 1 : 101;
  assert.equal(decoder.decode(packed(id, width, [0,0,0,0,0,0,0,0]))[0].stream, 'ganglion-resync-required');
  decoder.decode(new Uint8Array(20)); const p = decoder.decode(packed(id, width, [2,-1,0,4,2,-1,0,4]))[0]; assert.equal(p.samples!.eeg1[1], -4); assert.equal(p.samples!.eeg2[1], 2); assert.equal(p.nominalSampleRateHz, 200);
  assert.equal(decoder.decode(packed(id + 2, width, Array(8).fill(0)))[0].stream, 'ganglion-resync-required'); decoder.reset(); assert.equal(decoder.decode(packed(id, width, Array(8).fill(0)))[0].kind, 'status');
});
for (const width of [18, 19]) test(`Ganglion absolute ${width} matches independent firmware packing and wraps sequence`, () => {
  const decoder = createGanglionDecoder({ ganglionMode: 'msb-absolute' }), id = width === 18 ? 0 : 100, factor = 2 ** (24 - width);
  const values = [0, 128, -128, 256, 0, -256, 512, -512];
  const encoded = values.map(n => { let shifted = n >> (24 - width); shifted = n < 0 ? shifted | 1 : shifted & ~1; return shifted; });
  const p = decoder.decode(packed(id, width, encoded))[0]; assert.equal(p.samples!.eeg2[0], 128); assert.equal(p.samples!.eeg3[0], -128); assert.equal(p.samples!.eeg4[1], -512); assert.equal(p.metadata.width, width); assert.ok(factor > 0);
  decoder.decode(packed(id + 99, width, Array(8).fill(0))); assert.equal(decoder.decode(packed(id, width, Array(8).fill(0)))[0].metadata.gap, false);
});
test('Ganglion impedance/log fragments and explicit firmware requirement', () => {
  assert.throws(() => createGanglionDecoder({})); const decoder = createGanglionDecoder({ ganglionMode: 'legacy-delta' });
  const p = decoder.decode(new Uint8Array([201, ...new TextEncoder().encode('123Z\n')]))[0]; assert.equal(p.metadata.ohms, 123); assert.equal(p.metadata.channel, 1);
  assert.equal(decoder.decode(Uint8Array.of(207, 65))[0].metadata.messageComplete, true);
});
test('Muse EEG/PPG packed samples, all raw telemetry words and signed IMU', () => {
  const v = input(20); v.setUint16(0, 65535); v.setUint8(2, 255); v.setUint8(3, 240);
  const p = decodeMuse(padded(v), 'eeg0')[0]; assert.equal(p.samples!.TP9[0], 2047); assert.equal(p.samples!.TP9[1], -2048); assert.equal(p.counter, 65535); assert.equal(p.nominalSampleRateHz, 256);
  assert.equal(decodeMuse(v, 'ppg2')[0].samples!.red[0], 16773120); v.setInt16(2, -32768); assert.equal(decodeMuse(v, 'accelerometer')[0].samples!.x[0], -32768);
  const t = input(10); t.setUint16(2, 51200); t.setUint16(6, 77); const telemetry = decodeMuse(t, 'telemetry')[0]; assert.equal(telemetry.metadata.batteryPercent, 100); assert.equal(telemetry.metadata.unknownWord, 77);
  assert.deepEqual(encodeMuseCommand('p20'), Uint8Array.of(4,112,50,48,10)); assert.throws(() => encodeMuseCommand('bad\n'));
});
test('Peanut every fixed field, distinct debug4/debug5 and bounded unknown-code handling', () => {
  const v = input(50); v.setUint8(0, 0xb4); v.setInt32(1, -123, true); v.setUint8(25, 0xb5); v.setInt32(26, 456, true);
  const p = decodePeanut(padded(v))[0]; assert.equal(p.samples!['debug4.0'][0], -123); assert.equal(p.samples!['debug5.0'][0], 456);
  const mixed = decodePeanut(Uint8Array.of(2,0,255,0x90,0,0,0,0))[0]; assert.equal(mixed.kind, 'unknown'); assert.equal(mixed.metadata.unparsedOffset, 2); assert.throws(() => decodePeanut(Uint8Array.of(0xb6,1)));
});
test('Cyton serial framing fragmented at every split; embedded payload headers are data', () => {
  const data = new Uint8Array(cyton(17).buffer); data[5] = 0xa0; data[6] = 0xc0;
  for (let cut = 0; cut <= data.length; cut++) {
    const s = createDeviceStream({ profile: 'cyton', stream: 'serial' }), out: DevicePacket[] = [];
    s.push(data.subarray(0, cut), p => out.push(p)); s.push(data.subarray(cut), p => out.push(p)); assert.equal(out.length, 1); assert.equal(out[0].counter, 17); assert.equal(s.bufferedBytes, 0);
  }
});
for (const n of [16,32,128]) test(`FreeEEG${n} framing preserves embedded marker and all concatenated records`, () => {
  const s = createDeviceStream({ profile: `freeeeg${n}`, stream: 'serial' }), length = 1 + n * 3 + 12, data = new Uint8Array(length + 2); data.set([192,160]); data.set([192,160], 9);
  const out: DevicePacket[] = []; const combined = new Uint8Array([...data, ...data]);
  for (const byte of combined) s.push(Uint8Array.of(byte), p => out.push(p)); assert.equal(out.length, 2); assert.equal(s.bufferedBytes, 0);
});
test('nRF framing selects independent sensor lengths and routes every frame', () => {
  const s = createDeviceStream({ profile: 'nrf5x', stream: 'serial', environment: 'bme280' }); const out: DevicePacket[] = [];
  for (const [type, size] of [[2,225],[3,225],[4,243],[5,195],[6,74]]) s.push(new Uint8Array([240,240,type,0,...new Uint8Array(size)]), p => out.push(p));
  assert.deepEqual(out.map(p => p.stream), ['ads131m08','ads131m08-bank2','mpu6050','max3010x','bme280-firmware']);
});
test('Peanut streaming respects code widths so embedded AA AA never splits a field', () => {
  const s = createDeviceStream({ profile: 'peanut', stream: 'serial' }), out: DevicePacket[] = [];
  for (const byte of [170,170,0x90,170,170,0,0,2,0]) s.push(Uint8Array.of(byte), p => out.push(p));
  assert.equal(out.length, 2); assert.equal(out[0].samples!.hegRaw[0], 43690); assert.equal(out[1].samples!.poorSignal[0], 0); s.finish(() => {});
  s.push(Uint8Array.of(254,170,66,170,170,2,1),p=>out.push(p));assert.equal(out[2].kind,'unknown');assert.deepEqual(out[3].raw,Uint8Array.of(170,66));assert.equal(out[4].samples!.poorSignal[0],1);
});
test('Text streaming handles split UTF8, CRLF, startup logs, bounds and isolated instances', () => {
  const s = createDeviceStream({ profile: 'hegduino', stream: 'serial' }), other = createDeviceStream({ profile: 'hegduino', stream: 'serial' }), out: DevicePacket[] = [], b = new TextEncoder().encode('ready 🌿\r\n0|1|2|3\n');
  for (const byte of b) s.push(Uint8Array.of(byte), p => out.push(p)); assert.equal(out[0].text, 'ready 🌿'); assert.equal(out[1].deviceTime!.value, 0); assert.equal(other.bufferedBytes, 0);
  assert.throws(() => s.push(new Uint8Array(4097).fill(65), () => {})); assert.equal(s.bufferedBytes, 0); assert.throws(() => s.push(new Uint8Array(65537), () => {}));
  assert.equal(new TextDecoder().decode(encodeEspruinoCommand('print("🌿")')), '\x10print("🌿")\n');
});
test('Registry includes every missing legacy family and explicit sensor entry, without eager native modules', () => {
  for (const id of ['nrf5x','nrf5x-singleended','freeeeg16','freeeeg32','freeeeg32-optical','freeeeg128','hegduino','hegduino-v1','cyton','cyton-daisy','cognixion-one','statechanger','peanut','blueberry','blueberry2','espruino','muse','ganglion','ads131m08','arduino-ads','max3010x','mpu6050','bme280']) assert.equal(deviceProfiles[id].id, id);
});
test('Muse control reassembly handles quoted braces, split JSON and multiple objects', () => {
  const decoder = createMuseControlDecoder();
  const fragment = (text: string) => { const data = new TextEncoder().encode(text); return Uint8Array.of(data.length, ...data); };
  assert.deepEqual(decoder.decode(fragment('{"fw":"a}'))[0].metadata.messages, []);
  assert.deepEqual(decoder.decode(fragment('b","x":[1,2]}{"ok":true}'))[0].metadata.messages, [{fw:'a}b',x:[1,2]},{ok:true}]);
  decoder.reset(); assert.deepEqual(decoder.decode(fragment('{bad}'))[0].metadata.messages, [{malformedJson:'{bad}'}]);
});
test('Binary startup and malformed framing bytes remain raw log records', () => {
  const stream = createDeviceStream({profile:'cyton',stream:'serial'}), out: DevicePacket[]=[];
  stream.push(new Uint8Array([...new TextEncoder().encode('OpenBCI $$$\n'),...new Uint8Array(cyton(1).buffer)]),p=>out.push(p));
  assert.equal(out[0].kind,'log'); assert.equal(out[0].text,'OpenBCI $$$\n'); assert.equal(out[1].counter,1);
});
test('BLE text delivery defaults to whole notifications; explicit line mode handles fragmentation', () => {
  const packet = createDeviceStream({profile:'hegduino',stream:'data'}), out:DevicePacket[]=[];
  packet.push(new TextEncoder().encode('1|2|3'),p=>out.push(p)); assert.equal(out[0].samples!.heg[0],3);
  const line=createDeviceStream({profile:'hegduino',stream:'data',settings:{textFraming:'line'}});line.push(new TextEncoder().encode('1|2|'),p=>out.push(p));assert.equal(out.length,1);line.push(new TextEncoder().encode('3\n'),p=>out.push(p));assert.equal(out.length,2);
});
test('Explicit DSP conversion requires known timing/calibration, preserves source/raw and rejects mixed sizes', () => {
  const p=decodeAds131m08(input(225))[0];p.samples!.eeg1[0]=10;
  const reading={source:{targetUserId:'u',connectionId:'c',deviceId:'d',transport:'serial'},profileId:'nrf5x',stream:'eeg',sequence:100,receivedTimeMs:9999,packet:p};
  const block=deviceReadingToSignalBlock(reading,{sequence:3,sampleRateHz:250,startTimeMs:50,clockId:'device:boot1',channels:[{key:'eeg1',unit:'uV',scale:0.1}]});assert.equal(block.channels[0].values[0],1);assert.equal(p.samples!.eeg1[0],10);assert.equal(block.startTimeMs,50);assert.equal(block.source.targetUserId,'u');
  assert.throws(()=>deviceReadingToSignalBlock(reading,{sequence:3,sampleRateHz:250,startTimeMs:50,clockId:'device:boot1',channels:[{key:'eeg1',scale:0.1}]}),/unit/);
});
test('Worker runtime initializes isolated stream decoders and carries transferable raw/sample output', async () => {
  const messages: any[] = [], transferLists: Transferable[][] = [];
  const runtime = createDeviceWorkerRuntime({ post: (m,t=[]) => { messages.push(m); transferLists.push(t); } });
  await runtime.handle({ type:'init', id:1, profile:'blueberry2', streams:['long','short'] });
  await runtime.handle({ type:'decode', id:2, stream:'long', bytes:new Uint8Array(14) });
  assert.equal(messages[1].packets[0].stream, 'blueberry2-long'); assert.equal(transferLists[1].length, 4);
  await runtime.handle({ type:'close', id:3 }); await runtime.handle({ type:'decode', id:4, stream:'short', bytes:new Uint8Array(14) }); assert.equal(messages.at(-1).type, 'error');
});
test('Serial worker applies backpressure and closes its port after consumer acknowledgement', async () => {
  let controller!: ReadableStreamDefaultController<Uint8Array>, reads = 0, closes = 0; const messages: any[] = [];
  const port = { getInfo:()=>({usbVendorId:1,usbProductId:2}), async open() {}, async close(){closes++;}, readable:new ReadableStream<Uint8Array>({start(c){controller=c;},pull(){reads++;}}, {highWaterMark:0}), writable:new WritableStream<Uint8Array>() };
  const runtime = createDeviceWorkerRuntime({ post:m=>messages.push(m), getPorts:async()=>[port] });
  await runtime.handle({type:'init',id:1,profile:'hegduino',streams:['serial']}); await runtime.handle({type:'serial-open',id:2,usbVendorId:1,usbProductId:2});
  controller.enqueue(new TextEncoder().encode('1|2|3\n')); await new Promise(r=>setTimeout(r,5)); assert.equal(messages.filter(m=>m.type==='packets').length,1); const before=reads;
  await new Promise(r=>setTimeout(r,5)); assert.equal(reads,before); await runtime.handle({type:'ack'}); await runtime.handle({type:'close',id:3}); assert.equal(closes,1);
});
test('Serial close during delayed open releases only the late-owned port',async()=>{
  let open!:()=>void, closes=0;const messages:any[]=[];
  const port={getInfo:()=>({usbVendorId:1,usbProductId:2}),open:()=>new Promise<void>(r=>{open=r;}),async close(){closes++;},readable:new ReadableStream<Uint8Array>(),writable:new WritableStream<Uint8Array>()};
  const runtime=createDeviceWorkerRuntime({post:m=>messages.push(m),getPorts:async()=>[port]});await runtime.handle({type:'init',id:1,profile:'cyton',streams:['serial']});
  const connecting=runtime.handle({type:'serial-open',id:2,usbVendorId:1,usbProductId:2});await new Promise(r=>setTimeout(r,0));const closing=runtime.handle({type:'close',id:3});open();await Promise.all([connecting,closing]);assert.equal(closes,1);assert.equal(messages.some(m=>m.id===2&&m.type==='error'),true);
});
