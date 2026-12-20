/** Redacted, bounded acceptance report; the caller labels synthetic runs separately from physical runs. */
export async function runHarvestSoak({ host, durationMs = 72 * 3600000, everyMs = 60000, signal, onSample = () => {}, now = Date.now }) {
  if (!Number.isSafeInteger(durationMs) || durationMs < 1 || durationMs > 30 * 86400000 || !Number.isSafeInteger(everyMs) || everyMs < 1 || everyMs > 60000) throw Error('invalid-soak-window');
  const startedAtMs = now(), report = { schema: 'health-codec.harvest.soak.v1', startedAtMs, endedAtMs: startedAtMs, samples: 0, staleSamples: 0, clockSkewSamples: 0,
    unavailableSamples: 0, maxPending: 0, maxCaptureAgeMs: 0, blockedPipelineSamples: 0, recent: [] };
  while (!signal?.aborted) {
    const status = await host.status();report.samples++;report.endedAtMs = now();
    const freshness = status.freshness;
    if (freshness.state === 'stale') report.staleSamples++;
    if (freshness.state === 'clock-skew') report.clockSkewSamples++;
    if (freshness.state === 'unavailable') report.unavailableSamples++;
    report.maxPending = Math.max(report.maxPending, freshness.pending ?? 0);
    report.maxCaptureAgeMs = Math.max(report.maxCaptureAgeMs, freshness.captureAgeMs ?? 0);
    if ([status.connection, status.drive, status.sheets.retry, status.calendar?.retry].some(pipeline => pipeline?.state === 'blocked')) report.blockedPipelineSamples++;
    report.recent.push({ atMs: now(), freshness: freshness.state, pending: freshness.pending ?? null, connection: status.connection?.state ?? null, drive: status.drive.state, sheets: status.sheets.retry.state, calendar: status.calendar?.retry.state ?? null });
    if (report.recent.length > 64) report.recent.shift();
    await onSample(JSON.parse(JSON.stringify(report)));
    if (now() - startedAtMs >= durationMs) break;
    await new Promise(resolve => {
      let timer;const done = () => { clearTimeout(timer);signal?.removeEventListener('abort', done);resolve(); };
      timer = setTimeout(done, Math.min(everyMs, durationMs - (now() - startedAtMs)));signal?.addEventListener('abort', done, { once: true });if (signal?.aborted) done();
    });
  }
  return { ...report, endedAtMs: now(), interrupted: !!signal?.aborted };
}
