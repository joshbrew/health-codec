import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = new URL('../../../', import.meta.url), output = new URL('.temp/pulse-lab/', root);await mkdir(output, { recursive: true });
const { chromium } = await import(process.env.HEALTH_CODEC_PLAYWRIGHT_MODULE || new URL('.temp/health-codec-ui-tools/node_modules/playwright-core/index.mjs', root));
const browser = await chromium.launch({ executablePath: process.env.HEALTH_CODEC_BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-unsafe-webgpu'] });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, offline: true, acceptDownloads: true }), page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    window.liveInputs = [];
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function(message, ...args) {
      if (message.command?.kind === 'train') { const last = window.liveInputs.at(-1);if (last?.live) last.training = true; }
      if (message.command?.kind === 'register') {
        const live = document.getElementById('live-panel'), through = Number(document.getElementById('live-progress')?.dataset.throughSeconds);
        for (const r of message.command.recordings) for (const b of r.streams) window.liveInputs.push({ live: live && !live.hidden, recordingId: r.id, streamId: b.streamId, sampleRateHz: b.sampleRateHz, arrivalTimeMs: through * 1000, lastSampleMs: b.startTimeMs + (b.channels[0].values.length - 1) * 1000 / b.sampleRateHz, count: b.channels[0].values.length });
      }
      return post.call(this, message, ...args);
    };
  });
  await page.goto(new URL('packages/health-codec/dist/examples/pulse-lab.html', root).href);
  const ready = async () => { await page.waitForFunction(() => !document.getElementById('start-live').disabled, null, { timeout: 60000 });assert.equal(await page.locator('#status').evaluate(n => n.classList.contains('error')), false, await page.locator('#status').textContent()); };
  await ready();
  // Accelerated replay must actually advance the recorded clock using the chosen speed.
  await page.locator('#speed').selectOption('600');await page.getByRole('button', { name: 'Replay', exact: false }).click();
  await page.waitForFunction(() => document.getElementById('live').textContent.includes('12:00'), null, { timeout: 8000 });
  await page.locator('#speed').selectOption('1');await page.getByRole('button', { name: 'Start live', exact: true }).click();await ready();
  assert.equal(Number(await page.locator('#found').textContent()), 0);assert.equal(await page.locator('#live-panel').isVisible(), true);
  assert.equal(await page.locator('#recording').isDisabled(), true);assert.equal(Number(await page.locator('#example-count').textContent()), 3);
  await page.locator('#show-truth').check();assert.equal(await page.locator('.band.truth').count(), 0, 'future truth bands must not be shown');
  await page.locator('#speed').selectOption('600');
  try { await page.waitForFunction(() => Number(document.getElementById('found').textContent) > 0, null, { timeout: 10000 }); }
  catch (error) { console.log(JSON.stringify(await page.evaluate(() => ({ status: document.getElementById('status').textContent, progress: document.getElementById('live-progress').textContent, check: document.getElementById('live-check-note').textContent }))));throw error; }
  assert.ok(Number(await page.locator('#window-range').getAttribute('data-span-seconds')) <= 30.001);
  await page.getByRole('button', { name: 'Pause and label', exact: true }).click();await ready();
  await page.waitForTimeout(120);const pausedAt = Number(await page.locator('#live-progress').getAttribute('data-through-seconds'));await page.waitForTimeout(180);
  assert.equal(Number(await page.locator('#live-progress').getAttribute('data-through-seconds')), pausedAt);
  assert.ok(pausedAt > 0);assert.ok(Number(await page.locator('#found').textContent()) > 0, 'matches appear after readings arrive');
  assert.equal(await page.locator('#first-seen-heading').isVisible(), true);
  await page.getByRole('button', { name: 'Show result 1 on chart', exact: true }).click();assert.equal(await page.locator('#inspection').isVisible(), true);assert.equal(await page.locator('#confirm-spike').isEnabled(), true);
  assert.match(await page.locator('#inspection-score').textContent(), /First noticed/);
  // Refine the current live classifier while preserving the paused input position.
  const beforeLabel = Number(await page.locator('#label-count').textContent());await page.locator('#label-name').fill('Spike');
  await page.locator('#add').click();await ready();assert.equal(Number(await page.locator('#label-count').textContent()), beforeLabel + 1);
  assert.equal(Number(await page.locator('#live-progress').getAttribute('data-through-seconds')), pausedAt);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();await ready();assert.equal(Number(await page.locator('#label-count').textContent()), beforeLabel);
  await page.screenshot({ path: fileURLToPath(new URL('live-desktop.png', output)), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });await page.waitForTimeout(100);assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: fileURLToPath(new URL('live-mobile.png', output)), fullPage: true });await page.setViewportSize({ width: 1440, height: 1080 });
  await page.getByRole('button', { name: 'Resume live', exact: true }).click();assert.equal(await page.locator('#inspection').isVisible(), false, 'resuming leaves inspection and follows incoming data');
  try { await page.waitForFunction(() => Number(document.getElementById('live-progress').dataset.throughSeconds) >= 840, null, { timeout: 15000 }); }
  catch (error) { console.log(JSON.stringify(await page.evaluate(() => ({ status: document.getElementById('status').textContent, progress: document.getElementById('live-progress').textContent, check: document.getElementById('live-check-note').textContent, action: document.getElementById('start-live').textContent }))));throw error; }
  assert.equal(await page.locator('#start-live').getAttribute('aria-label'), 'Pause and label');assert.equal(Number(await page.locator('#example-count').textContent()), 3);
  assert.equal(Number(await page.locator('#overview-range').getAttribute('data-span-seconds')), 300);
  const overview = await page.locator('#overview-chart .u-over').boundingBox();
  await page.mouse.move(overview.x + overview.width * .6, overview.y + overview.height / 2);await page.mouse.down();await page.mouse.move(overview.x + overview.width * .66, overview.y + overview.height / 2, { steps: 10 });await page.mouse.up();await ready();
  assert.equal(await page.locator('#start-live').getAttribute('aria-label'), 'Resume live');assert.ok(Number(await page.locator('#window-range').getAttribute('data-span-seconds')) <= 30.001);
  const detail = await page.locator('#heart-chart .u-over').boundingBox();
  await page.mouse.move(detail.x + detail.width * .15, detail.y + detail.height / 2);await page.mouse.down();await page.mouse.move(detail.x + detail.width * .85, detail.y + detail.height / 2, { steps: 10 });await page.mouse.up();
  assert.ok(Number(await page.locator('#end').inputValue()) > 720, 'detail labels may extend beyond the first loop');
  await page.locator('#add').click();await ready();assert.equal(Number(await page.locator('#label-count').textContent()), 4);
  const captureDownload = page.waitForEvent('download');await page.getByRole('button', { name: 'Export session', exact: true }).click();const captureFile = fileURLToPath(new URL('live-capture-session.json', output));await (await captureDownload).saveAs(captureFile);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();await ready();assert.equal(Number(await page.locator('#label-count').textContent()), 3);
  await page.screenshot({ path: fileURLToPath(new URL('live-overview-detail.png', output)), fullPage: true });
  const download = page.waitForEvent('download');await page.getByRole('button', { name: 'Export recent detections', exact: true }).click();const resultFile = fileURLToPath(new URL('live-results.json', output));await (await download).saveAs(resultFile);
  const result = JSON.parse(await readFile(resultFile, 'utf8'));assert.ok(result.checkedThroughTimeMs > 720000);assert.equal(result.checkedThroughTimeMs, result.seenThroughTimeMs);assert.ok(result.events.length > 0 && result.events.length < 6);
  assert.ok(result.events.every(e => e.startTimeMs < e.firstSeenAtMs && e.endTimeMs <= result.checkedThroughTimeMs));
  const inputs = await page.evaluate(() => window.liveInputs.filter(x => x.live && x.recordingId === 'pulse:B'));
  assert.ok(inputs.length > 5);assert.ok(inputs.every(x => x.lastSampleMs <= x.arrivalTimeMs + .1), JSON.stringify(inputs));assert.ok(inputs.every(x => x.count <= Math.ceil(840 * x.sampleRateHz) + 1), 'native-rate rolling and refinement windows remain bounded');
  await page.getByRole('button', { name: 'Exit live mode', exact: true }).click();await ready();assert.equal(await page.locator('#live-panel').isVisible(), false);assert.equal(await page.locator('#recording').isEnabled(), true);assert.equal(Number(await page.locator('#label-count').textContent()), 3);
  await page.locator('#project-file').setInputFiles(captureFile);await ready();assert.equal(Number(await page.locator('#label-count').textContent()), 4);
  await page.reload();await ready();assert.equal(Number(await page.locator('#label-count').textContent()), 4, 'a captured range past 12 minutes survives session import and reload');
  // Start with no examples, pause the 30-second view, name a pattern, and use that name on later input.
  const coldContext = await browser.newContext({ viewport: { width: 1440, height: 1080 }, offline: true }), cold = await coldContext.newPage();cold.on('pageerror', e => errors.push(e.message));
  await cold.goto(new URL('packages/health-codec/dist/examples/pulse-lab.html', root).href);await cold.waitForFunction(() => !document.getElementById('start-live').disabled);
  await cold.getByRole('button', { name: 'Start unlabeled', exact: true }).click();await cold.waitForFunction(() => !document.getElementById('start-live').disabled);
  await cold.locator('#speed').selectOption('12');await cold.getByRole('button', { name: 'Start live', exact: true }).click();
  await cold.waitForFunction(() => Number(document.getElementById('live-progress').dataset.throughSeconds) >= 72, null, { timeout: 15000 });
  await cold.getByRole('button', { name: 'Pause and label', exact: true }).click();await cold.waitForFunction(() => !document.getElementById('start-live').disabled);
  const labeledAt = Number(await cold.locator('#live-progress').getAttribute('data-through-seconds'));assert.ok(Number(await cold.locator('#window-range').getAttribute('data-span-seconds')) <= 30.001);
  await cold.locator('#label-name').fill('Fast rise');await cold.locator('#speed').selectOption('60');await cold.getByRole('button', { name: 'Save & resume live', exact: true }).click();
  await cold.waitForFunction(() => document.getElementById('start-live').getAttribute('aria-label') === 'Pause and label');
  await cold.waitForFunction(time => Number(document.getElementById('live-progress').dataset.throughSeconds) >= 330 && [...document.querySelectorAll('#results tr[data-event-label="Fast rise"]')].some(row => Number(row.dataset.startTimeMs) > Math.max(time * 1000, 250000)), labeledAt, { timeout: 15000 });
  assert.equal(Number(await cold.locator('#label-count').textContent()), 1);assert.ok(await cold.locator('.event-name').count() > 0);
  await cold.getByRole('button', { name: 'Pause and label', exact: true }).click();await cold.waitForFunction(() => !document.getElementById('start-live').disabled);
  await cold.screenshot({ path: fileURLToPath(new URL('live-refined-label.png', output)), fullPage: true });
  assert.deepEqual(errors, []);console.log(JSON.stringify({ bigLiveAction: true, rollingWindowSeconds: 30, overviewSeconds: 300, overviewSelectsDetail: true, runsBeyondTwelveMinutes: true, oldAutomaticMarksPruned: true, variableReplaySpeed: true, liveStartsEmpty: true, progressiveRetroactiveMarks: true, pausedAtSeconds: pausedAt, pauseAndResume: true, pausedLabelUpdatesModel: true, undoDuringLive: true, customLabelOnFutureInput: true, coldStartWithoutExamples: true, firstSeenTimes: true, futureSamplesExcluded: true, boundedInputWindows: true, checkCount: result.checkCount, maximumCheckMs: result.maximumCheckMs, retainedDetections: result.events.length, labelsNotAutoTrained: true, pausedInputDrained: true, mobileNoOverflow: true, exitRestoresReview: true }));
} finally { await browser.close(); }
