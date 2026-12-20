import { queryPermission, requestPermission } from '@zos/app';
import { start, stop } from '@zos/app-service';
import { readConsent, SERVICE } from './consent';
import { serviceRunning } from './background';
import { readCareConsent, writeCareConsent } from './care-consent';

/** Care reminders share the native minute wake but never enable sensor collection. */
export function createCareBackgroundControl(onStatus) {
  let closed = false, busy = false, generation = 0;
  return {
    enabled: readCareConsent,
    toggle() {
      if (closed || busy) return;busy = true;const version = ++generation, enable = !readCareConsent();
      const current = () => !closed && generation === version;
      let completed = false;
      const done = info => { if (!current() || completed) return;completed = true;busy = false;if (info?.result !== true && enable) writeCareConsent(false);onStatus(info?.result === true ? enable ? 'Care reminders enabled' : 'Care reminders paused' : 'Check background permission and retry'); };
      if (!enable) {
        writeCareConsent(false);
        if (!readConsent().enabled && serviceRunning()) { try { if (stop({ file: SERVICE, complete_func: done }) !== 0) done({ result: false }); } catch { done({ result: false }); } }
        else done({ result: true });return;
      }
      const permissions = ['device:os.bg_service', 'device:os.notification'];let resolved = false;
      const grant = results => {
        if (!current() || resolved) return;resolved = true;
        if (!Array.isArray(results) || results.length !== permissions.length || !results.every(r => r === 2)) { done({ result: false });return; }
        writeCareConsent(true);
        if (serviceRunning()) { done({ result: true });return; }
        try { if (start({ file: SERVICE, complete_func: done }) !== 0) done({ result: false }); } catch { done({ result: false }); }
      };
      try { const existing = queryPermission({ permissions });if (existing.every(r => r === 2)) grant(existing);
        else { const result = requestPermission({ permissions, callback: grant });if (result === 2) grant(permissions.map(() => 2));else if (result !== 0) grant([0]); }
      } catch { done({ result: false }); }
    },
    close() { closed = true;generation++; },
  };
}
