import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = new URL('../../../', import.meta.url), output = new URL('.temp/pulse-lab/', root);
await mkdir(output, { recursive: true });
const { chromium } = await import(process.env.HEALTH_CODEC_PLAYWRIGHT_MODULE || new URL('.temp/health-codec-ui-tools/node_modules/playwright-core/index.mjs', root));
const browser = await chromium.launch({ executablePath: process.env.HEALTH_CODEC_BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-unsafe-webgpu'] });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1080 }, offline: true, acceptDownloads: true });
  const page = await context.newPage(), errors = [], external = [];
  page.on('pageerror', e => errors.push(e.message));page.on('request', request => { if (/^https?:/.test(request.url())) external.push(request.url()); });
  const ready = async () => { await page.waitForFunction(() => !document.getElementById('detect').disabled, null, { timeout: 60000 });assert.equal(await page.locator('#status').evaluate(n => n.classList.contains('error')), false, await page.locator('#status').textContent()); };
  await page.goto(new URL('packages/health-codec/dist/examples/pulse-lab.html', root).href);await ready();
  const initial = { detected: Number(await page.locator('#found').textContent()), labels: Number(await page.locator('#example-count').textContent()), status: await page.locator('#status').textContent() };
  assert.equal(initial.labels, 3);assert.ok(initial.detected >= 4, JSON.stringify(initial));
  // Inspect is read-only, visibly identifies one result and marks its exact boundaries.
  await page.getByRole('button', { name: 'Show result 1 on chart', exact: true }).click();
  assert.equal(await page.locator('#inspection').isVisible(), true);assert.match(await page.locator('#inspection-title').textContent(), /Result 1: 0:42–1:10/);
  assert.match(await page.locator('#inspection-score').textContent(), /not the chance/);assert.equal(Number(await page.locator('#example-count').textContent()), 3);
  assert.equal(await page.locator('.band.inspected').count(), 1);assert.equal(await page.locator('.band.inspected .boundary').count(), 2);assert.equal(await page.locator('tr.is-inspected').count(), 1);
  assert.match(await page.locator('.event-explanation').textContent(), /estimated leading rise/);
  assert.match(await page.locator('#inspection-context').textContent(), /not a guarantee/);
  assert.match(await page.locator('#inspection-summary').textContent(), /Peak within that interval/);
  assert.equal(await page.locator('.peak-marker .peak-caption').count(), 1);
  assert.match(await page.locator('.band.inspected').getAttribute('aria-label'), /matched interval/);
  await page.getByRole('button', { name: 'Show result 2 on chart', exact: true }).click();assert.match(await page.locator('#inspection-title').textContent(), /Result 2:/);
  assert.equal(await page.locator('.band.inspected').count(), 1);assert.equal(await page.locator('tr.is-inspected').count(), 1);
  await page.screenshot({ path: fileURLToPath(new URL('inspection-desktop.png', output)), fullPage: true });
  // Only the explicit labeling action changes training examples; Undo restores them.
  await page.locator('#confirm-spike').click();await ready();assert.equal(Number(await page.locator('#example-count').textContent()), 4);assert.equal(await page.locator('#inspection').isVisible(), false);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();await ready();assert.equal(Number(await page.locator('#example-count').textContent()), 3);
  await page.getByRole('button', { name: 'Show result 1 on chart', exact: true }).click();await page.getByRole('button', { name: 'Back to full recording', exact: true }).click();
  assert.equal(await page.locator('#inspection').isVisible(), false);assert.equal(await page.locator('.band.inspected').count(), 0);assert.equal(await page.locator('tr.is-inspected').count(), 0);
  await page.getByRole('button', { name: 'Replay', exact: false }).click();await page.waitForFunction(() => document.getElementById('live').textContent.includes('bpm'));
  await page.getByRole('button', { name: 'Pause', exact: false }).click();
  const chartBounds = await page.locator('.u-over').boundingBox();
  await page.mouse.move(chartBounds.x + chartBounds.width * .4, chartBounds.y + chartBounds.height * .5);await page.mouse.down();
  await page.mouse.move(chartBounds.x + chartBounds.width * .47, chartBounds.y + chartBounds.height * .5, { steps: 12 });await page.mouse.up();
  assert.ok(Number(await page.locator('#end').inputValue()) - Number(await page.locator('#start').inputValue()) > 4, 'dragging must select an interval');
  await page.locator('#show-truth').check();const evaluation = await page.locator('#evaluation').textContent();
  await page.screenshot({ path: fileURLToPath(new URL('desktop.png', output)), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });await page.getByRole('button', { name: 'Show result 3 on chart', exact: true }).click();await page.waitForTimeout(200);assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  await page.screenshot({ path: fileURLToPath(new URL('mobile.png', output)), fullPage: true });await page.setViewportSize({ width: 1440, height: 1080 });
  // Add an example from B; it must persist, and the UI must identify that B now has labels.
  await page.locator('#start').fill('42');await page.locator('#end').fill('70');await page.getByRole('button', { name: 'Save label', exact: true }).click();await ready();assert.equal(Number(await page.locator('#example-count').textContent()), 4);
  await page.reload();await ready();assert.equal(Number(await page.locator('#example-count').textContent()), 4);assert.match(await page.locator('#model-note').textContent(), /Includes saved examples/);
  // Export both a reproducible session and the entire offline app.
  const sessionDownload = page.waitForEvent('download');await page.getByRole('button', { name: 'Export session', exact: true }).click();const sessionFile = fileURLToPath(new URL('session.json', output));await (await sessionDownload).saveAs(sessionFile);
  const appDownload = page.waitForEvent('download');await page.getByRole('button', { name: 'Save HTML', exact: true }).click();const copiedApp = new URL('saved-pulse-lab.html', output);await (await appDownload).saveAs(fileURLToPath(copiedApp));
  // No-spike data must produce zero matches. Undo restores the previous dataset AND all labels.
  await page.locator('#height').fill('0');await page.getByRole('button', { name: 'Generate new signal', exact: false }).click();await ready();assert.equal(Number(await page.locator('#found').textContent()), 0);assert.equal(Number(await page.locator('#example-count').textContent()), 0);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();await ready();assert.equal(Number(await page.locator('#example-count').textContent()), 4);assert.ok(Number(await page.locator('#found').textContent()) >= 4);
  await page.getByRole('button', { name: 'Start unlabeled', exact: true }).click();await ready();assert.equal(Number(await page.locator('#example-count').textContent()), 0);
  await page.locator('#project-file').setInputFiles(sessionFile);await ready();assert.equal(Number(await page.locator('#example-count').textContent()), 4);
  // Malformed imports are rejected before changing saved examples.
  const invalid = fileURLToPath(new URL('invalid.json', output));await writeFile(invalid, JSON.stringify({ version: 1, settings: {}, annotations: [{ id: 'bad' }], selected: 'pulse:B', threshold: .72, rise: 12 }));
  await page.locator('#project-file').setInputFiles(invalid);await page.waitForFunction(() => !document.getElementById('detect').disabled);assert.equal(await page.locator('#status').evaluate(n => n.classList.contains('error')), true);assert.equal(Number(await page.locator('#example-count').textContent()), 4);
  // A downloaded copy works independently in a completely new, offline browser context.
  const freshContext = await browser.newContext({ offline: true });await freshContext.addInitScript(() => Object.defineProperty(navigator, 'gpu', { value: undefined }));
  const copy = await freshContext.newPage();copy.on('pageerror', e => errors.push(e.message));copy.on('request', request => { if (/^https?:/.test(request.url())) external.push(request.url()); });
  await copy.goto(copiedApp.href);await copy.waitForFunction(() => !document.getElementById('detect').disabled, null, { timeout: 60000 });assert.ok(Number(await copy.locator('#found').textContent()) >= 4, await copy.locator('#status').textContent());
  assert.match(await copy.locator('#backend-note').textContent(), /Canvas/);
  await copy.getByRole('button', { name: 'Show result 1 on chart', exact: true }).click();assert.equal(await copy.locator('#inspection').isVisible(), true);assert.equal(await copy.locator('.band.inspected').count(), 1);
  assert.deepEqual(errors, []);assert.deepEqual(external, []);
  console.log(JSON.stringify({ offlineSingleFile: true, ...initial, evaluation, readOnlyInspectionWithBoundaries: true, explicitReviewLabelAndUndo: true, playbackAndDragSelection: true, persistedLabels: 4, zeroSpikeCheck: true, undoAndSessionImport: true, invalidImportPreservesLabels: true, downloadedAppWorksOffline: true, noGpuFallback: true, mobileNoOverflow: true, externalRequests: external.length }));
} finally { await browser.close(); }
