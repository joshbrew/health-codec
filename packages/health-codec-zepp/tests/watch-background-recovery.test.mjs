import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { isPassiveMetric } from '../app/lib/metric-catalog.js';
import { watchContext } from './watch-background-fixture.mjs';

const source = (await readFile(new URL('../app/app-service/collector.js', import.meta.url), 'utf8')).replace(/^import .*;\r?\n/gm, '');
const settle = () => new Promise(resolve => setImmediate(resolve));

function fixture() {
  const state = { now: 60_000, consent: { enabled: true, intervalMinutes: 1, metrics: ['steps', 'sleep'] },
    callbacks: [], sends: [], reads: 0, stops: 0, exits: 0, faults: {} };
  let service;
  const fail = key => { if (state.faults[key]) throw Error('native-detail'); };
  runInNewContext(source, watchContext({
    AppService: value => { service = value; }, exit() { state.exits++; },
    Time: class {
      constructor() { fail('clockConstructor'); }
      getTime() { fail('clock');return state.now; }
      onPerMinute(callback) { state.callbacks.push(callback);fail('registration'); }
    },
    readConsent() { fail('consent');return state.consent; },
    isPassiveMetric,
    filterSnapshot(snapshot, consent) {
      return { schema: snapshot.schema, observedAt: snapshot.observedAt, capture: snapshot.capture,
        ...Object.fromEntries(consent.metrics.filter(key => snapshot[key]).map(key => [key, snapshot[key]])) };
    },
    splitLiveSnapshot: snapshot => [snapshot],
    createSensors: () => ({
      snapshot() { fail('snapshot');state.reads++;return { schema: 'health-codec.zepp.snapshot.v1', observedAt: state.now, steps: { current: 0 }, sleep: { info: { totalTime: 10 } } }; },
      stop() { state.stops++;fail('cleanup'); },
    }),
    getApp: () => ({ _options: { globalData: { messaging: { call({ params }) {
      state.sends.push(params);
      return state.deliver ? state.deliver(params) : Promise.resolve();
    } } } } }),
  }));
  return { state, service, tick: () => state.callbacks.at(-1)() };
}

for (const fault of ['consent', 'clock', 'snapshot']) test('transient ' + fault + ' failure leaves the next native minute usable', async () => {
  const f = fixture();f.service.onInit();f.state.faults[fault] = true;
  assert.doesNotThrow(f.tick);assert.equal(f.state.sends.length, 0);
  f.state.faults[fault] = false;f.state.now += 60_000;f.tick();await settle();
  assert.equal(f.state.sends.length, 1);assert.equal(f.service.sending, false);
});

for (const fault of ['consent', 'clockConstructor', 'registration']) test('startup ' + fault + ' failure exits cleanly and fences installed callbacks', async () => {
  const f = fixture();f.state.faults[fault] = true;
  assert.doesNotThrow(() => f.service.onInit());assert.equal(f.state.exits, 1);
  f.state.faults[fault] = false;
  for (const tick of f.state.callbacks) tick();await settle();assert.equal(f.state.sends.length, 0);
});

test('destroy/restart fences old native minute callbacks and old delivery completions', async () => {
  const f = fixture();let finishOld, finishNew;
  f.state.deliver = () => new Promise(resolve => { finishOld = resolve; });
  f.service.onInit();const oldTick = f.state.callbacks[0];oldTick();
  f.service.onDestroy();f.service.onInit();f.state.now += 60_000;
  oldTick();assert.equal(f.state.sends.length, 1);
  f.state.deliver = () => new Promise(resolve => { finishNew = resolve; });
  f.tick();assert.equal(f.state.sends.length, 2);assert.equal(f.service.sending, true);
  finishOld();await settle();assert.equal(f.service.sending, true);
  f.state.now += 60_000;f.tick();assert.equal(f.state.sends.length, 2);
  finishNew();await settle();assert.equal(f.service.sending, false);f.service.onDestroy();
});

test('an observed deselection permanently removes retained retry metrics even if selected again before retry', async () => {
  const f = fixture();f.state.consent.intervalMinutes = 5;f.state.now = 300_000;
  f.state.deliver = () => Promise.reject(Error('offline'));
  f.service.onInit();f.tick();await settle();assert.ok(f.state.sends[0].sleep);
  f.state.consent.metrics = ['steps'];f.state.now = 360_000;f.tick();
  f.state.consent.metrics = ['steps', 'sleep'];f.state.now = 600_000;
  f.state.deliver = () => Promise.resolve();f.tick();await settle();
  assert.equal(f.state.sends.length, 2);assert.equal(f.state.sends[1].sleep, undefined);
  assert.equal(f.state.sends[1].steps.current, 0);assert.equal(f.state.sends[1].observedAt, 300_000);assert.equal(f.state.reads, 1);
});

test('consent withdrawal exits even when sensor teardown throws, and callbacks remain fenced', async () => {
  const f = fixture();f.service.onInit();f.tick();await settle();
  f.state.faults.cleanup = true;f.state.consent.enabled = false;f.state.now += 60_000;
  assert.doesNotThrow(f.tick);assert.equal(f.state.exits, 1);
  assert.doesNotThrow(() => f.service.onDestroy());f.tick();assert.equal(f.state.sends.length, 1);
});

test('in-flight native wakes observe deselection before an eventual failed send is retried', async () => {
  const f = fixture();let rejectSend;
  f.state.deliver = () => new Promise((_resolve, reject) => { rejectSend = reject; });
  f.service.onInit();f.tick();
  f.state.consent.metrics = ['steps'];f.state.now += 60_000;f.tick();assert.equal(f.state.sends.length, 1);
  f.state.consent.metrics = ['steps', 'sleep'];rejectSend(Error('offline'));await settle();
  f.state.deliver = () => Promise.resolve();f.state.now += 60_000;f.tick();await settle();
  assert.equal(f.state.sends.length, 2);assert.equal(f.state.sends[1].sleep, undefined);
  assert.equal(f.state.sends[1].observedAt, 60_000);assert.equal(f.state.reads, 1);
});

test('replacing all selected metrics discards an obsolete retry window and captures fresh selected data', async () => {
  const f = fixture();f.state.consent.metrics = ['sleep'];
  f.state.deliver = () => Promise.reject(Error('offline'));
  f.service.onInit();f.tick();await settle();
  f.state.consent.metrics = ['steps'];f.state.now += 60_000;f.state.deliver = () => Promise.resolve();
  f.tick();await settle();
  assert.equal(f.state.sends.length, 2);assert.equal(f.state.sends[1].sleep, undefined);
  assert.equal(f.state.sends[1].observedAt, 120_000);assert.equal(f.state.reads, 2);
});

test('invalid clocks never sample or send, while recovery retains native observation time', async () => {
  const f = fixture();f.service.onInit();
  for (const now of [NaN, Infinity, -60_000, 8.64e15 + 60_000]) { f.state.now = now;f.tick(); }
  await settle();assert.equal(f.state.reads, 0);
  f.state.now = 0;f.tick();await settle();assert.equal(f.state.sends[0].observedAt, 0);
});
