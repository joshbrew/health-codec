import { trackNativeSession, untrackNativeSession } from '../../native/lifecycle.mjs';
import { onWeartRecovery } from './recovery.mjs';
// Module-level helpers avoid retaining acquisition caches after a terminal failure.
const retainReceipt = (marker, receipt) => { marker.close = () => Promise.resolve(receipt); };
const releaseMarker = marker => () => untrackNativeSession(marker);
/** Register before handing a controlled owner to callbacks/common/server code.
 * The generic server sees retained uncertainty even if setup never returns a common handle.
 */
export function trackWeartControl(close) {
  const marker = { close };trackNativeSession(marker);return marker;
}
export function settleWeartControl(marker, endpoint, receipt) {
  if (!marker) return;
  if (!receipt.forced) { untrackNativeSession(marker);return; }
  retainReceipt(marker, receipt);
  if (receipt.quarantine) onWeartRecovery(endpoint, receipt.quarantine.id, releaseMarker(marker));
}
