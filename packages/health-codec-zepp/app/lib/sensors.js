import { HeartRate, Step, Sleep, Time, Calorie, Distance, Stand, FatBurning, Pai, BloodOxygen, Stress, BodyTemperature, Wear, Battery } from '@zos/sensor';
import { getDeviceInfo } from '@zos/device';
import { liveSampleLimit, passiveFields, updateMetrics, updateSampleLimit } from './metric-catalog';

/** Lazily allocate one instance per requested sensor and reuse it for this owner.
 * Creating the coordinator or enumerating .api does not allocate native sensors.
 * Native values are retained; unavailable passive metrics are omitted.
 * @param {(bpm: number) => void} onHeartRate Foreground live callback in native bpm.
 * @param {(count: number) => void} onSteps Native step count callback.
 */
export function createSensors(onHeartRate, onSteps) {
  const core = {};
  const coreTypes = { heartRate: HeartRate, steps: Step, sleep: Sleep, time: Time };
  const coreSensor = key => {
    if (!core[key]) core[key] = new coreTypes[key]();
    return core[key];
  };
  const readTime = () => coreSensor('time').getTime();
  const validTime = value => Number.isSafeInteger(value) && value >= 0 && value <= 8.64e15;
  let active = null;
  const pending = [];
  let latest = null;
  const buffered = [];
  let head = 0, dropped = 0;
  const optional = {};
  const updates = {};
  const readers = {
    calories: () => [Calorie, s => ({ current: s.getCurrent(), target: s.getTarget() })],
    distance: () => [Distance, s => ({ current: s.getCurrent() })],
    standing: () => [Stand, s => ({ current: s.getCurrent(), target: s.getTarget() })],
    fatBurning: () => [FatBurning, s => ({ current: s.getCurrent(), target: s.getTarget() })],
    pai: () => [Pai, s => ({ total: s.getTotal(), today: s.getToday() })],
    bloodOxygen: () => [BloodOxygen, s => s.getCurrent()],
    stress: () => [Stress, s => s.getCurrent()],
    skinTemperature: () => [BodyTemperature, s => s.getCurrent()],
    wearStatus: () => [Wear, s => ({ status: s.getStatus() })],
    battery: () => [Battery, s => ({ current: s.getCurrent() })],
  };
  function optionalSensor(key) {
    if (!optional[key]) {
      const [Sensor, read] = readers[key]();
      if (typeof Sensor === 'function') optional[key] = { sensor: new Sensor(), read };
    }
    return optional[key];
  }

  function optionalReading(key, { sensor, read }) {
    const value = read(sensor);
    const fields = {};
    for (const field of passiveFields[key]) if (Number.isFinite(value?.[field])) fields[field] = value[field];
    return Object.keys(fields).length ? fields : undefined;
  }

  function trackUpdate(key, reading) {
    const observedAt = readTime();
    if (!reading || !validTime(observedAt)) return false;
    const channel = updates[key] || (updates[key] = { readings: [], head: 0, dropped: 0 });
    const point = { observedAt, ...reading };
    if (channel.readings.length < updateSampleLimit) channel.readings.push(point);
    else {
      channel.readings[channel.head] = point;
      channel.head = (channel.head + 1) % updateSampleLimit;
      channel.dropped++;
    }
    return true;
  }
  /** Drain only this owner's bounded heart-rate samples, retaining native bpm and watch UTC milliseconds.
   * @returns {{samples: {observedAt: number, bpm: number}[], dropped: number}}
   */
  function takeLive() {
    const samples = buffered.slice(head).concat(buffered.slice(0, head));
    const result = { samples, dropped };
    buffered.length = 0;
    head = 0;
    dropped = 0;
    return result;
  }
  function takeUpdates() {
    const result = {};
    for (const [key, { readings, head, dropped }] of Object.entries(updates)) {
      result[key] = { updates: head ? readings.slice(head).concat(readings.slice(0, head)) : readings, dropped };
      delete updates[key];
    }
    return result;
  }
  function stop() {
    active = null;
    latest = null;
    buffered.length = 0;
    head = 0;
    dropped = 0;
    for (const key of Object.keys(updates)) delete updates[key];
    // Attempt every teardown; retain failed removals for a later explicit retry.
    let failed = false;
    for (let i = pending.length - 1; i >= 0; i--) {
      try { pending[i]();pending.splice(i, 1); } catch (_) { failed = true; }
    }
    if (failed) throw new Error('sensor-cleanup-failed');
  }
  return {
    api: {
      /** Native HeartRate instance; construction can throw if unavailable. Does not subscribe.
       * @returns {import('@zos/sensor').HeartRate}
       */
      get heartRate() { return coreSensor('heartRate'); },
      /** Native Step instance; resolving this handle does not construct heart-rate or sleep sensors.
       * @returns {import('@zos/sensor').Step}
       */
      get steps() { return coreSensor('steps'); },
      /** Native Sleep instance, with all SDK methods and the original native clocks.
       * @returns {import('@zos/sensor').Sleep}
       */
      get sleep() { return coreSensor('sleep'); },
    },
    /** Register selected live callbacks. A selected core startup failure rolls back acquired registrations.
     * @param {import('../../lib/data.mjs').ZeppMetric[]} metrics
     */
    start(metrics = ['heartRate', 'steps']) {
      if (active) return;
      if (pending.length) throw new Error('sensor-cleanup-required');
      const session = {};
      active = session;
      const hrChanged = () => {
        if (active !== session) return;
        let value, observedAt;
        try {
          value = coreSensor('heartRate').getCurrent(); // Only valid inside this documented callback.
          observedAt = readTime();
        } catch (_) { return; }
        if (!Number.isFinite(value) || !validTime(observedAt)) return;
        latest = value;
        const sample = { observedAt, bpm: latest };
        if (buffered.length < liveSampleLimit) buffered.push(sample);
        else {
          buffered[head] = sample;
          head = (head + 1) % liveSampleLimit;
          dropped++;
        }
        onHeartRate(latest);
      };
      const stepsChanged = () => {
        if (active !== session) return;
        let current;
        try {
          current = coreSensor('steps').getCurrent();
          if (!Number.isFinite(current) || !trackUpdate('steps', { current })) return;
        } catch (_) { return; }
        onSteps(current);
      };
      try {
        // Record cleanup before registration: a native registration can install then throw.
        if (metrics.includes('heartRate')) {
          const heart = coreSensor('heartRate');
          pending.push(() => heart.offCurrentChange(hrChanged));
          heart.onCurrentChange(hrChanged);
        }
        if (active !== session) return; // A synchronous host callback may stop us.
        if (metrics.includes('steps')) {
          const steps = coreSensor('steps');
          pending.push(() => steps.offChange(stepsChanged));
          steps.onChange(stepsChanged);
          if (active === session) onSteps(steps.getCurrent());
        }
        for (const key of updateMetrics) {
          if (active !== session || key === 'steps' || !metrics.includes(key)) continue;
          let entry;
          try { entry = optionalSensor(key); } catch (_) { continue; }
          if (typeof entry?.sensor.onChange !== 'function' || typeof entry.sensor.offChange !== 'function') continue;
          const listener = () => {
            if (active !== session) return;
            try { trackUpdate(key, optionalReading(key, entry)); } catch (_) { /* Unavailable measurement. */ }
          };
          const release = () => entry.sensor.offChange(listener);
          pending.push(release);
          try { entry.sensor.onChange(listener); }
          catch (_) {
            release();
            pending.pop();
          }
        }
      } catch (_) {
        stop();
        throw new Error('sensor-start-failed');
      }
    },
    stop,
    takeLive,
    takeUpdates,
    /** Read selected native metrics without enabling high-rate acquisition.
     * @param {import('../../lib/data.mjs').ZeppMetric[]} metrics
     * @returns {import('../../lib/data.mjs').ZeppSnapshot} Native units and midnight-relative sleep clocks retained.
     */
    snapshot(metrics = ['heartRate', 'steps', 'sleep']) {
      const observedAt = readTime();
      if (!validTime(observedAt)) throw new Error('sensor-clock-unavailable');
      const result = {
        schema: 'health-codec.zepp.snapshot.v1',
        observedAt,
      };
      try {
        const { width, height, deviceSource } = getDeviceInfo();
        const device = {};
        for (const [key, value] of [['width', width], ['height', height]]) {
          if (Number.isInteger(value) && value > 0 && value <= 4096) device[key] = value;
        }
        if (Number.isSafeInteger(deviceSource) && deviceSource >= 0) device.sourceCode = deviceSource;
        if (Object.keys(device).length) result.device = device;
      } catch (_) { /* Optional metadata cannot prevent selected sensor reads. */ }
      // Native permissions can be revoked independently. Keep collecting the
      // remaining selected sensors when one reading is unavailable.
      if (metrics.includes('heartRate')) {
        try {
          const heart = coreSensor('heartRate');
          result.heartRate = { current: latest, last: heart.getLast(), resting: heart.getResting() };
        } catch (_) {}
      }
      if (metrics.includes('steps')) {
        try {
          const steps = coreSensor('steps');
          result.steps = { current: steps.getCurrent(), target: steps.getTarget() };
        } catch (_) {}
      }
      if (metrics.includes('sleep')) {
        try {
          const sleep = coreSensor('sleep');
          result.sleep = { info: sleep.getInfo(), stages: sleep.getStage(), stageConstants: sleep.getStageConstantObj() };
        } catch (_) {}
      }
      for (const key of metrics) {
        if (!Object.prototype.hasOwnProperty.call(readers, key)) continue;
        try {
          const entry = optionalSensor(key);
          const reading = entry && optionalReading(key, entry);
          if (reading) result[key] = reading;
        } catch (_) {
          // Optional sensors can be absent or inaccessible on this firmware.
        }
      }
      return result;
    },
  };
}
