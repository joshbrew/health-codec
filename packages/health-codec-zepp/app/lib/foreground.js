import { Accelerometer, Gyroscope, Geolocation, Barometer, Compass, Time, checkSensor, FREQ_MODE_HIGH } from '@zos/sensor';
import { queryPermission, requestPermission } from '@zos/app';
import { foregroundFields, foregroundMetrics } from './metric-catalog';

export function createForegroundSensors() {
  const constructors = { accelerometer: Accelerometer, gyroscope: Gyroscope, location: Geolocation, barometer: Barometer, compass: Compass };
  let session;
  let preparing = false;
  let generation = 0;
  const cleanup = [];
  const clock = new Time();
  let cancelPermission;

  function stop() {
    generation++;
    cancelPermission?.();
    session = undefined;
    let failed = false;
    for (let i = cleanup.length - 1; i >= 0; i--) {
      try { cleanup[i](); cleanup.splice(i, 1); }
      catch (_) { failed = true; }
    }
    if (failed) throw Error('foreground-cleanup-required');
  }

  async function start(metrics) {
    if (session || preparing || cleanup.length) throw Error('foreground-already-owned');
    const wanted = foregroundMetrics.filter(key => metrics.includes(key));
    if (!wanted.length) return [];
    preparing = true;
    const attempt = ++generation;
    try {
      const supported = wanted.filter(key => {
        try { return typeof constructors[key] === 'function' && checkSensor(constructors[key]) === true; }
        catch (_) { return false; }
      });
      const permissions = supported.map(key => foregroundFields[key].permission);
      let granted = [];
      if (permissions.length) {
        granted = queryPermission({ permissions });
        if (!permissions.every((_, index) => granted?.[index] === 2)) {
          granted = await new Promise(resolve => {
            cancelPermission = () => resolve([]);
            const status = requestPermission({ permissions, callback: resolve });
            if (status === 2) resolve(permissions.map(() => 2));
            else if (status !== 0) resolve([]);
          });
        }
      }
      if (attempt !== generation) return wanted;
      const active = {};
      session = active;
      for (const [index, key] of supported.entries()) {
        if (granted?.[index] !== 2) continue;
        const sensor = new constructors[key]();
        const channel = { samples: [], head: 0, dropped: 0 };
        const motion = key === 'accelerometer' || key === 'gyroscope';
        const listener = () => {
          if (session !== active) return;
          try {
            const observedAt = clock.getTime();
            if (!Number.isSafeInteger(observedAt) || observedAt < 0 || observedAt > 8.64e15) return;
            let values;
            if (key === 'location') {
              if (sensor.getStatus() !== 'A') return;
              const latitude = sensor.getLatitude({ format: 'DD' });
              const longitude = sensor.getLongitude({ format: 'DD' });
              if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return;
              values = [latitude, longitude];
            } else if (key === 'barometer') {
              values = [sensor.getAirPressure(), sensor.getAltitude()];
            } else if (key === 'compass') {
              if (!sensor.getStatus()) return;
              const heading = sensor.getDirectionAngle();
              if (heading < 0 || heading > 360) return;
              values = [heading];
            } else {
              const { x, y, z } = sensor.getCurrent();
              values = [x, y, z];
            }
            if (!values.every(Number.isFinite)) return;
            const limit = foregroundFields[key].limit;
            const sample = [observedAt, ...values];
            if (channel.samples.length < limit) channel.samples.push(sample);
            else {
              channel.samples[channel.head] = sample;
              channel.head = (channel.head + 1) % limit;
              channel.dropped++;
            }
          } catch (_) {
            // A native callback may arrive before a reading is available.
          }
        };
        // Install cleanup before calling the SDK. A native method can mutate and then throw.
        if (key !== 'barometer') cleanup.push(() => sensor.stop());
        cleanup.push(() => sensor.offChange(listener));
        if (motion || key === 'compass' && typeof sensor.setFreqMode === 'function') sensor.setFreqMode(FREQ_MODE_HIGH);
        sensor.onChange(listener);
        if (key !== 'barometer') sensor.start();
        active[key] = channel;
      }
      return wanted.filter(key => !active[key]);
    } catch (error) {
      stop();
      throw error;
    } finally {
      cancelPermission = undefined;
      preparing = false;
    }
  }

  return {
    start,
    stop,
    take() {
      const result = {};
      for (const [key, channel] of Object.entries(session || {})) {
        if (!channel.samples.length) continue;
        const { samples, head, dropped } = channel;
        result[key] = { samples: head ? samples.slice(head).concat(samples.slice(0, head)) : samples, dropped };
        channel.samples = [];
        channel.head = 0;
        channel.dropped = 0;
      }
      return result;
    },
  };
}
