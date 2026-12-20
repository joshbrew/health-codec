import { queryPermission, requestPermission } from '@zos/app';
import { start, stop, getAllAppServices } from '@zos/app-service';
import { readConsent, writeConsent, SERVICE } from './consent';
import { isPassiveMetric } from './metric-catalog';
import { readCareConsent } from './care-consent';

export function serviceRunning() {
  try { return getAllAppServices().includes(SERVICE); } catch (_) { return null; }
}

// Both watch pages own the same permission/start/stop workflow. Closing a page
// invalidates its pending permission callbacks and leaves an enabled service alone.
export function createBackgroundControl(onStatus, onChange = () => {}) {
  const control = {
    closed: false,
    changing: false,
    generation: 0,
    state() { return { ...readConsent(), running: readConsent().enabled ? serviceRunning() : false, changing: this.changing }; },
    close() { this.closed = true;this.generation++; },
    selectionChanged() {
      if (readConsent().metrics.some(isPassiveMetric)) return;
      writeConsent({ enabled: false });
      this.generation++;
      this.changing = false;
      onStatus('Select at least one background sensor');
      if (serviceRunning() && !readCareConsent()) {
        try { stop({ file: SERVICE, complete_func: () => {} }); }
        catch (_) { onStatus('Collection disabled · retry service stop'); }
      }
      onChange(this.state());
    },
    toggle() {
      if (this.closed || this.changing) return;
      const running = serviceRunning() === true && readConsent().enabled;
      if (!running && !readConsent().metrics.some(isPassiveMetric)) {
        onStatus('Select at least one background sensor');
        return;
      }
      this.changing = true;
      const generation = ++this.generation;
      const current = () => !this.closed && generation === this.generation;
      const finish = text => {
        if (!current()) return;
        this.changing = false;
        this.generation++;
        onChange(this.state());
        onStatus(text);
      };
      let completed = false;
      const done = info => {
        if (completed || !current()) return;
        completed = true;
        const success = info?.result === true;
        if (!running && !success) writeConsent({ enabled: false });
        finish(success ? running ? 'Background stopped' : 'Enabled · you can close this app' : 'Could not change background');
      };
      try {
        if (running) {
          writeConsent({ enabled: false });
          if (readCareConsent()) { done({ result: true });return; }
          const result = stop({ file: SERVICE, complete_func: done });
          if (result !== 0) finish('Could not stop service · collection disabled');
          return;
        }
        let resolved = false;
        const grant = granted => {
          if (resolved || !current()) return;
          resolved = true;
          if (!granted) { finish('Background permission not granted');return; }
          if (!readConsent().metrics.some(isPassiveMetric)) { finish('Select at least one background sensor');return; }
          try {
            writeConsent({ enabled: true });
            if (serviceRunning() === true) { done({ result: true });return; }
            const result = start({ file: SERVICE, complete_func: done });
            // The official API documents numeric admission codes and a boolean completion.
            if (result !== 0 && current()) {
              writeConsent({ enabled: false });
              finish('Background unavailable · check device support');
            }
          } catch (_) {
            if (current()) {
              writeConsent({ enabled: false });
              finish('Background unavailable · retry setup');
            }
          }
        };
        const permissions = ['device:os.bg_service'];
        if (queryPermission({ permissions })[0] === 2) grant(true);
        else {
          onStatus('Waiting for background permission');
          const result = requestPermission({ permissions, callback: results => grant(Array.isArray(results) && results[0] === 2) });
          if (result === 2) grant(true);
          else if (result !== 0) grant(false);
        }
      } catch (_) { finish('Background setup unavailable · retry'); }
    },
  };
  return control;
}
