/* Independent foreground Bangle.js companion. ES5 syntax; no imports, eval, persistent recording or networking.
 * Protocol HC1: length + CRC framed binary samples, allowlisted inert-comment commands, one credited data frame.
 * Sensor timestamps are callback times from getTime(), relative to app launch. They are not sensor hardware clocks.
 */
function HealthCodecBangleCompanion(env) {
  var sensors = [null,
    { event: 'HRM-raw', fields: ['raw','filt','bpm','confidence'] },
    { event: 'accel', fields: ['x','y','z'] },
    { event: 'mag', fields: ['x','y','z','dx','dy','dz','heading'] },
    { event: 'pressure', fields: ['temperature','pressure','altitude'] },
    { event: 'HRM', fields: ['bpm','confidence'] }
  ];
  var bangle = env.Bangle, origin = env.time() * 1000, session = 0, mask = 0, batchId = 0, outstanding = 0, claims = 0, releaseErrors = 0;
  var streams = {}, timer, ticks = 0, flushCounter = 0, cursor = 0, dead = false, lastCommandId = 0;
  var capacity = 32, maxFrameBytes = 256, leaseTicks = 50, flushTicks = 3;
  var supported = 2;
  if (typeof bangle.setHRMPower === 'function') { supported |= 16; if (env.board === 'BANGLEJS2') supported |= 1; }
  if (typeof bangle.setCompassPower === 'function') supported |= 4;
  if (typeof bangle.setBarometerPower === 'function') supported |= 8;
  // 512 bytes avoids eight interpreted bit steps per transmitted byte.
  var crcTable = new Uint16Array(256), tableIndex, tableBit, tableValue;
  for (tableIndex = 0; tableIndex < 256; tableIndex++) {
    tableValue = tableIndex << 8;
    for (tableBit = 0; tableBit < 8; tableBit++) tableValue = tableValue & 32768 ? (tableValue << 1 ^ 4129) & 65535 : tableValue << 1 & 65535;
    crcTable[tableIndex] = tableValue;
  }
  function crc(bytes, length) {
    var value = 65535, at;
    for (at = 0; at < length; at++) value = (value << 8 ^ crcTable[(value >>> 8) ^ bytes[at]]) & 65535;
    return value;
  }
  function frame(type, id, stream, count, payload) {
    var bytes = new Uint8Array(18 + payload.length), view = new DataView(bytes.buffer);
    if (bytes.length > maxFrameBytes) throw Error('Frame budget exceeded');
    bytes[0] = 72; bytes[1] = 67; bytes[2] = 1; bytes[3] = type;
    view.setUint16(4, bytes.length, true); view.setUint32(6, session, true); view.setUint32(10, id, true); bytes[14] = stream; bytes[15] = count;
    bytes.set(payload, 16); view.setUint16(bytes.length - 2, crc(bytes, bytes.length - 2), true);
    env.write(bytes);
  }
  function control(id, value, type) {
    var text = JSON.stringify(value), bytes = new Uint8Array(text.length), i;
    for (i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
    frame(type || 1, id, 0, 0, bytes);
  }
  function note(text) { if (env.status) env.status(text); }
  function halt() {
    var discarded = 0, key, stream;
    if (timer !== undefined) { env.clearInterval(timer); timer = undefined; }
    for (key in streams) { stream = streams[key]; discarded += stream.count; bangle.removeListener(sensors[key].event, stream.listener); }
    streams = {}; outstanding = 0;
    mask = 0; releaseErrors = 0;
    if (claims & 1) { try { bangle.setHRMPower(0, 'health-codec'); claims &= ~1; } catch (_) { releaseErrors++; } }
    if (claims & 4) { try { bangle.setCompassPower(0, 'health-codec'); claims &= ~4; } catch (_) { releaseErrors++; } }
    if (claims & 8) { try { bangle.setBarometerPower(0, 'health-codec'); claims &= ~8; } catch (_) { releaseErrors++; } }
    return discarded;
  }
  function fault(code) {
    var discarded = halt(); note('Stopped: ' + code);
    try { if (session) control(0, { code: 1, error: code, discardedSamples: discarded, releaseErrors: releaseErrors }, 3); } catch (_) { /* No retry queue on a failed link. */ }
  }
  function pump(partial) {
    if (!mask || outstanding) return;
    var n, id, stream, stride, maxCount, count, payload, view, row, col, readAt, at;
    for (n = 0; n < 5; n++) {
      id = (cursor + n) % 5 + 1; stream = streams[id]; if (!stream || !stream.count) continue;
      stride = 8 * (sensors[id].fields.length + 1); maxCount = Math.floor((maxFrameBytes - 22) / stride);
      if (!partial && stream.count < maxCount) continue;
      count = Math.min(maxCount, stream.count); payload = new Uint8Array(4 + count * stride); view = new DataView(payload.buffer);
      view.setUint32(0, stream.sentSamples, true); at = 4;
      for (row = 0; row < count; row++) {
        readAt = ((stream.head + row) % capacity) * (sensors[id].fields.length + 1);
        for (col = 0; col <= sensors[id].fields.length; col++, at += 8) view.setFloat64(at, stream.buffer[readAt + col], true);
      }
      if (batchId >= 4294967295) { fault('sequence-exhausted'); return; }
      outstanding = ++batchId; cursor = id % 5;
      // Mark before writing: the host can acknowledge during a test/runtime callback.
      stream.head = (stream.head + count) % capacity; stream.count -= count; stream.sentSamples += count;
      try { frame(2, outstanding, id, count, payload); } catch (_) { fault('transport-write-failed'); }
      return;
    }
  }
  function collect(id, event) {
    var stream = streams[id]; if (!stream || !mask) return;
    var timestamp = env.time() * 1000 - origin, fields = sensors[id].fields, at, i, value;
    if (!isFinite(timestamp) || timestamp < 0 || stream.lastTime !== undefined && timestamp <= stream.lastTime) { fault('clock-not-increasing'); return; }
    if (stream.count >= capacity) { fault('sensor-buffer-overflow'); return; }
    if (stream.sentSamples + stream.count >= 4294967295) { fault('sample-sequence-exhausted'); return; }
    stream.lastTime = timestamp; at = ((stream.head + stream.count) % capacity) * (fields.length + 1); stream.buffer[at++] = timestamp;
    for (i = 0; i < fields.length; i++) { value = event[fields[i]]; stream.buffer[at++] = typeof value === 'number' && isFinite(value) ? value : NaN; }
    stream.count++; pump(false);
  }
  function start(selected) {
    var id, stride, stream;
    mask = selected; batchId = 0; ticks = 0; flushCounter = 0; outstanding = 0; cursor = 0;
    try {
      for (id = 1; id <= 5; id++) if (selected & 1 << (id - 1)) {
        stride = sensors[id].fields.length + 1;
        stream = { buffer: new Float64Array(capacity * stride), head: 0, count: 0, sentSamples: 0 };
        stream.listener = (function(sensorId) { return function(event) { collect(sensorId, event); }; })(id);
        streams[id] = stream; bangle.on(sensors[id].event, stream.listener);
      }
      if (selected & 17) { claims |= 1; bangle.setHRMPower(1, 'health-codec'); }
      if (!mask) throw Error('Startup interrupted');
      if (selected & 4) { claims |= 4; bangle.setCompassPower(1, 'health-codec'); }
      if (selected & 8) { claims |= 8; bangle.setBarometerPower(1, 'health-codec'); }
      if (!mask) throw Error('Startup interrupted');
      timer = env.setInterval(function() { if (++ticks >= leaseTicks) { fault('host-lease-expired'); return; } pump(++flushCounter % flushTicks === 0); }, 100);
      note('Streaming. Exit to stop.');
    } catch (error) { halt(); throw error; }
  }
  function validInt(value) { return typeof value === 'number' && isFinite(value) && Math.floor(value) === value && value > 0 && value <= 4294967295; }
  function command(value) {
    if (!value || typeof value !== 'object' || !validInt(value.s) || !validInt(value.id)) return;
    var op = value.op;
    if (['hello','start','stop','ping','ack'].indexOf(op) < 0) return;
    if (op === 'hello') {
      if (mask) { if (session === value.s) control(value.id, { op: op, code: 2, error: 'already-streaming' }); return; }
      session = value.s; lastCommandId = value.id; batchId = 0; outstanding = 0;
      control(value.id, { op: op, code: 0, mask: supported, board: String(env.board).slice(0, 24), firmware: String(env.firmware).slice(0, 24), leaseMs: 5000, clock: 'system-relative-callback-ms' }); return;
    }
    if (value.s !== session) return;
    if (op === 'ack') {
      if (!mask) return;
      if (value.id !== outstanding) { fault('invalid-credit-ack'); return; }
      outstanding = 0; ticks = 0; pump(false); return;
    }
    if (value.id <= lastCommandId) { fault('replayed-control-command'); return; }
    lastCommandId = value.id; ticks = 0;
    if (op === 'ping') { control(value.id, { op: op, code: 0 }); return; }
    if (op === 'stop') { var discarded = halt(); note(releaseErrors ? 'Sensor release failed. Exit to retry.' : 'Ready. No sensors requested.'); control(value.id, { op: op, code: releaseErrors ? 4 : 0, discardedSamples: discarded, error: releaseErrors ? 'sensor-release-failed' : undefined }); return; }
    if (mask) { control(value.id, { op: op, code: 2, error: 'already-streaming' }); return; }
    if (claims) { control(value.id, { op: op, code: 4, error: 'prior-sensor-release-failed' }); return; }
    if (!validInt(value.mask) || value.mask > 31 || (value.mask & supported) !== value.mask) { control(value.id, { op: op, code: 3, error: 'unsupported-stream-selection' }); return; }
    try { start(value.mask); control(value.id, { op: op, code: 0, mask: value.mask }); }
    catch (_) { control(value.id, { op: op, code: 4, error: 'sensor-start-failed' }); }
  }
  var line = '', dropping = false;
  function receive(input) {
    if (dead) return;
    var i, ch, parsed;
    for (i = 0; i < input.length; i++) {
      ch = typeof input === 'string' ? input.charCodeAt(i) : input[i];
      if (ch === 10) {
        if (!dropping && line.indexOf('//HC1 ') === 0) { try { parsed = JSON.parse(line.slice(6)); command(parsed); } catch (_) { fault('invalid-command'); } }
        line = ''; dropping = false;
      } else if (ch !== 13) {
        if (ch < 32 || ch > 126 || line.length >= 127) { line = ''; dropping = true; }
        else if (!dropping) line += String.fromCharCode(ch);
      }
    }
  }
  return { receive: receive,
    disconnect: function() { halt(); session = 0; lastCommandId = 0; line = ''; dropping = false; note('Disconnected. Sensors released.'); },
    destroy: function() { halt(); dead = true; session = 0; line = ''; },
    state: function() { var buffered = 0, key; for (key in streams) buffered += streams[key].count; return { mask: mask, outstanding: outstanding, buffered: buffered, supportedMask: supported, claims: claims, releaseErrors: releaseErrors }; }
  };
}

// Only a foreground watch app starts this wrapper. Browser/Node test harnesses inject a synthetic platform.
if (typeof Bangle !== 'undefined' && typeof Bluetooth !== 'undefined' && typeof NRF !== 'undefined') {
  (function() {
    var previousConsole = E.getConsole(), cleaned = false;
    var app = HealthCodecBangleCompanion({ Bangle: Bangle, board: process.env.BOARD, firmware: process.env.VERSION,
      time: getTime, write: function(bytes) { Bluetooth.write(bytes); }, setInterval: setInterval, clearInterval: clearInterval,
      status: function(text) { g.clear(true); g.setFont('6x8', 2).setFontAlign(0, -1).drawString('health-codec', g.getWidth()/2, 20); g.setFont('6x8', 1).drawString(g.wrapString(text, g.getWidth()-16).join('\n'), g.getWidth()/2, 62); }
    });
    // Keep protocol comments out of the REPL while this app owns UART. No service changes or uploads.
    E.setConsole('Terminal', { force: true });
    function cleanup() { if (cleaned) return; cleaned = true; app.destroy(); Bluetooth.removeListener('data', app.receive); NRF.removeListener('disconnect', disconnected); E.removeListener('kill', cleanup); E.setConsole(previousConsole, { force: false }); }
    function disconnected() { app.disconnect(); }
    Bluetooth.on('data', app.receive); NRF.on('disconnect', disconnected); E.on('kill', cleanup);
    Bangle.setUI({ mode: 'custom', back: function() { load(); }, remove: cleanup });
    g.clear(true); g.setFont('6x8', 2).setFontAlign(0, -1).drawString('health-codec', g.getWidth()/2, 20); g.setFont('6x8', 1).drawString('Ready. Connect from your app.\nNo sensors requested.\nBack / exit to stop.', g.getWidth()/2, 62);
  })();
}
