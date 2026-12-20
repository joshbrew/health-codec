// Development-only platform for the exact watch companion source loaded by bangle.html.
// This is not an Espruino firmware emulator or evidence of physical Bluetooth/sensor compatibility.
import { bangleStreams } from '../dist/local/bangle/index.js';
export function createBangleSimulation() {
  const events = new Map(), timers = new Map(); let now = 0, nextTimer = 0, receive, disconnected, app, drainPending = false;
  const waiters = [];
  const Bangle = {
    on(name, fn) { const values = events.get(name) || []; values.push(fn); events.set(name, values); },
    removeListener(name, fn) { events.set(name, (events.get(name) || []).filter(value => value !== fn)); },
    setHRMPower() {}, setCompassPower() {}, setBarometerPower() {}
  };
  function drain() {
    if (!drainPending) return;
    let state = app.state();
    if (!state.outstanding && state.buffered) {
      for (let n = 0; n < 3; n++) for (const fn of [...timers.values()]) fn();
      state = app.state();
    }
    if (!state.outstanding && !state.buffered) { drainPending = false; for (const done of waiters.splice(0)) done(); }
  }
  app = globalThis.HealthCodecBangleCompanion({ Bangle, board: 'BANGLEJS2', firmware: 'synthetic-platform', time: () => 100000 + now / 1000,
    setInterval(fn) { const id = ++nextTimer; timers.set(id, fn); return id; }, clearInterval(id) { timers.delete(id); },
    write(bytes) { const owned = Uint8Array.from(bytes); for (let at = 0; at < owned.length; at += 13) receive?.(owned.subarray(at, at + 13)); }
  });
  return {
    transport: { deviceId: 'synthetic-bangle', deviceName: 'Bangle companion replay', kind: 'synthetic',
      listen(data, failed) { receive = data; disconnected = failed; return () => { receive = disconnected = undefined; }; },
      async write(bytes) { app.receive(String.fromCharCode(...bytes)); drain(); },
      close() { app.disconnect(); for (const done of waiters.splice(0)) done(); drainPending = false; }
    },
    advance(ms) { now += ms; },
    emit(stream, sample) { for (const fn of [...(events.get(bangleStreams[stream].event) || [])]) fn(sample); },
    flush() { drainPending = true; return new Promise(resolve => { waiters.push(resolve); drain(); }); },
    destroy() { app.destroy(); disconnected?.(new Error('Synthetic platform closed')); for (const done of waiters.splice(0)) done(); },
    state() { return app.state(); }
  };
}
