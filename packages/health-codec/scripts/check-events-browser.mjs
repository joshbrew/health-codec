import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = new URL('../../../', import.meta.url);
const { chromium } = await import(process.env.HEALTH_CODEC_PLAYWRIGHT_MODULE || new URL('.temp/health-codec-ui-tools/node_modules/playwright-core/index.mjs', root));
await mkdir(new URL('.temp/event-lab/', root), { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.HEALTH_CODEC_BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', headless: true, args: ['--enable-unsafe-webgpu'] });
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1050 } });page.setDefaultTimeout(30000);const errors = [];page.on('pageerror', error => errors.push(error.message));
  const url = process.env.HEALTH_CODEC_EVENTS_URL || 'http://127.0.0.1:4175';await page.goto(url);
  await page.waitForFunction(() => !document.getElementById('train').disabled && document.getElementById('status').textContent.includes('candidate events'), null, { timeout: 60000 });
  assert.ok(Number(await page.locator('#detected').textContent()) >= 5, 'starter must detect repeated injected events in changed-rate/duration B');
  await page.locator('#backend').selectOption('cpu');await page.locator('#recording').selectOption({ index: 0 });await page.waitForFunction(() => !document.getElementById('train').disabled);
  for (const [start, end, label, background] of [[9, 10, 'event', false], [15, 16, 'event', false], [21, 22, 'event', false], [1, 2, 'background', true], [6, 7, 'background', true]]) {
    await page.locator('#start').fill(String(start));await page.locator('#end').fill(String(end));await page.locator('#label').fill(label);await page.locator('#background').setChecked(background);
    await page.getByRole('button', { name: 'Save labeled interval' }).click();await page.waitForFunction(() => !document.getElementById('train').disabled);
    assert.equal(await page.locator('#status').evaluate(node => node.classList.contains('error')), false, await page.locator('#status').textContent());
  }
  assert.equal(Number(await page.locator('#annotation-count').textContent()), 6);
  await page.reload();await page.waitForFunction(() => !document.getElementById('train').disabled && document.getElementById('status').textContent.includes('candidate events'));
  assert.equal(Number(await page.locator('#annotation-count').textContent()), 6, 'all labels must survive reload');
  await page.locator('#recording').selectOption({ index: 1 });await page.waitForFunction(() => !document.getElementById('train').disabled);
  await page.locator('#backend').selectOption('onnx');await page.getByRole('button', { name: 'Train & find events' }).click();await page.waitForFunction(() => !document.getElementById('train').disabled);
  assert.match(await page.locator('#compute').textContent(), /onnx-wasm/, await page.locator('#status').textContent());
  const downloadPromise = page.waitForEvent('download');await page.getByRole('button', { name: 'Download ONNX model' }).click();const download = await downloadPromise;assert.match(download.suggestedFilename(), /\.onnx$/);
  const gpu = await page.evaluate(async () => {
    const { createWebGpuEventMatcher } = await import('/dist/analysis/webgpu.js'), { normalizedCorrelation } = await import('/dist/analysis/index.js');
    const matcher = await createWebGpuEventMatcher();if (!matcher) return { available: false };
    try {
      const channels = [Float64Array.from({ length: 1024 }, (_, i) => 1e6 + Math.sin(i * .21)), Float64Array.from({ length: 1024 }, (_, i) => Math.cos(i * .17))];channels[1][400] = NaN;
      const template = channels.map(ch => ch.slice(100, 164)), expected = normalizedCorrelation(channels, template), actual = await matcher.match(channels, template);let maximumError = 0;
      for (let i = 0; i < expected.length; i++) { if (Number.isNaN(expected[i]) !== Number.isNaN(actual[i])) throw Error('GPU missing-window mask differs');if (Number.isFinite(expected[i])) maximumError = Math.max(maximumError, Math.abs(expected[i] - actual[i])); }
      if (maximumError > .0005) throw Error('GPU/CPU NCC error ' + maximumError);return { available: true, maximumError, windows: actual.length };
    } finally { matcher.close(); }
  });
  await page.locator('#backend').selectOption('cpu');await page.locator('#method').selectOption('template');await page.getByRole('button', { name: 'Train & find events' }).click();await page.waitForFunction(() => !document.getElementById('train').disabled);
  await page.screenshot({ path: fileURLToPath(new URL('.temp/event-lab/desktop.png', root)), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'mobile must not overflow');
  await page.screenshot({ path: fileURLToPath(new URL('.temp/event-lab/mobile.png', root)), fullPage: true });
  assert.deepEqual(errors, []);console.log(JSON.stringify({ initialChangedRateDetection: true, labelsPersisted: 6, onnxWasm: true, onnxExport: true, gpu, mobileNoOverflow: true, renderer: await page.locator('#renderer').textContent() }));
} finally { await browser.close(); }
