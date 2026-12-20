import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { backgroundMinutes, deliverySeconds, metricChoices, isPassiveMetric } from '../app/lib/metric-catalog.js';

async function fixture(options = {}) {
  const state = { widgets: [], consent: { enabled: false, metrics: ['steps'] }, running: false, starts: 0, stops: 0, requests: 0, permissionCallback: null, serviceCallback: null, queryResult: 0, permissionResult: 0, startResult: 0, stopResult: 0, ...options };
  let page;
  const source = await readFile(new URL('../app/page/privacy.js', import.meta.url), 'utf8');
  const control = await readFile(new URL('../app/lib/background.js', import.meta.url), 'utf8');
  runInNewContext(control.replace(/^import .*;\r?\n/gm, '').replaceAll('export ', '') + '\n' + source.replace(/^import .*;\r?\n/gm, ''), {
    Page: value => { page = value; }, getDeviceInfo: () => ({ width: 466 }), SERVICE: 'app-service/collector',
    backgroundMinutes, deliverySeconds, metricChoices, isPassiveMetric, readCareConsent: () => false,
    ui: { widget: { TEXT: 'text', BUTTON: 'button' }, align: { CENTER_H: 1 }, prop: { MORE: 1 },
      createWidget(kind, props) { const widget = { kind, props, setProperty(_name, value) { Object.assign(this.props, value); } };state.widgets.push(widget);return widget; } },
    readConsent: () => ({ ...state.consent, metrics: [...state.consent.metrics] }),
    writeConsent: change => Object.assign(state.consent, change),
    getAllAppServices: () => { if (state.throwServiceList) throw Error('private-native-detail');return state.running ? ['app-service/collector'] : []; },
    queryPermission() { if (state.throwQuery) throw Error('private-native-detail');return [state.queryResult]; },
    requestPermission({ callback }) { state.requests++;state.permissionCallback = callback;if (state.throwPermission) throw Error('private-native-detail');return state.permissionResult; },
    start({ complete_func }) { state.starts++;state.serviceCallback = complete_func;if (state.throwStart) throw Error('private-native-detail');return state.startResult; },
    stop({ complete_func }) { state.stops++;state.serviceCallback = complete_func;return state.stopResult; },
  });
  page.build();
  return { state, page, toggle: () => page.toggle.props.click_func(), deselectSteps: () => state.widgets.find(w => w.props.text?.endsWith(' Steps')).props.click_func(), status: () => page.status.props.text };
}

test('already-authorized setup is single-flight until native completion and duplicate completions are ignored', async () => {
  const f = await fixture({ queryResult: 2 });f.toggle();f.toggle();assert.equal(f.state.starts, 1);assert.equal(f.state.requests, 0);assert.equal(f.state.consent.enabled, true);
  f.state.serviceCallback({ result: true });assert.equal(f.page.background.changing, false);assert.match(f.status(), /Enabled/);
  f.state.serviceCallback({ result: false });assert.equal(f.state.consent.enabled, true);
});
test('immediate permission approval starts without waiting for a callback and a duplicate grant cannot start twice', async () => {
  const f = await fixture({ permissionResult: 2 });f.toggle();assert.equal(f.state.starts, 1);
  f.state.permissionCallback([2]);assert.equal(f.state.starts, 1);
});
test('permission unavailable or denied leaves collection disabled and permits another attempt', async () => {
  for (const permissionResult of [1, 9]) {
    const f = await fixture({ permissionResult });f.toggle();assert.equal(f.state.starts, 0);assert.equal(f.state.consent.enabled, false);assert.equal(f.page.background.changing, false);
    f.state.permissionCallback([2]);assert.equal(f.state.starts, 0);
  }
  const f = await fixture();f.toggle();f.state.permissionCallback([0]);assert.equal(f.state.starts, 0);assert.equal(f.page.background.changing, false);
});
test('delayed approval cannot start after page destruction', async () => {
  const f = await fixture();f.toggle();f.page.onDestroy();f.state.permissionCallback([2]);assert.equal(f.state.starts, 0);assert.equal(f.state.consent.enabled, false);
});
test('deselecting the last metric fences pending permission grants even after a later selection', async () => {
  const f = await fixture();f.toggle();const oldGrant = f.state.permissionCallback;
  f.deselectSteps();assert.equal(f.page.background.changing, false);oldGrant([2]);assert.equal(f.state.starts, 0);
  f.deselectSteps();oldGrant([2]);assert.equal(f.state.starts, 0);
  f.state.queryResult = 2;f.toggle();assert.equal(f.state.starts, 1);
});
test('native start return-code, callback and exception failures leave disabled intent and retryable UI', async () => {
  for (const options of [{ startResult: 5 }, { throwStart: true }, { throwQuery: true }]) {
    const f = await fixture({ queryResult: 2, ...options });f.toggle();assert.equal(f.state.consent.enabled, false);assert.equal(f.page.background.changing, false);assert.doesNotMatch(f.status(), /private-native-detail/);
  }
  const f = await fixture({ queryResult: 2 });f.toggle();f.state.serviceCallback({ result: false });assert.equal(f.state.consent.enabled, false);assert.equal(f.page.background.changing, false);
});
test('stale native completion cannot rewrite a newer page intent after closing', async () => {
  const f = await fixture({ queryResult: 2 });f.toggle();f.page.onDestroy();f.state.consent.enabled = true;
  f.state.serviceCallback({ result: false });assert.equal(f.state.consent.enabled, true);
});
test('stopping disables collection before native teardown and a rejected stop is explicit and retryable', async () => {
  const f = await fixture({ running: true, consent: { enabled: true, metrics: ['steps'] }, stopResult: 3 });
  f.toggle();assert.equal(f.state.stops, 1);assert.equal(f.state.consent.enabled, false);assert.equal(f.page.background.changing, false);assert.match(f.status(), /Could not stop/);
});
test('no selected metric performs no permission request or start', async () => {
  const f = await fixture({ consent: { enabled: false, metrics: [] } });f.toggle();assert.equal(f.state.starts, 0);assert.equal(f.state.requests, 0);assert.match(f.status(), /Select/);
});
test('permission adapter exception cannot be followed by a late grant that starts acquisition', async () => {
  const f = await fixture({ throwPermission: true });f.toggle();assert.equal(f.page.background.changing, false);assert.doesNotMatch(f.status(), /private-native-detail/);
  f.state.permissionCallback([2]);assert.equal(f.state.starts, 0);assert.equal(f.state.consent.enabled, false);
});
test('a native start failure completion after immediate rejection cannot overwrite a newer intent', async () => {
  const f = await fixture({ queryResult: 2, startResult: 5 });f.toggle();assert.equal(f.page.background.changing, false);
  f.state.consent.enabled = true;f.state.serviceCallback({ result: false });assert.equal(f.state.consent.enabled, true);
});
test('a denied service-status query leaves permission setup accessible and reports an unknown status', async () => {
  const f = await fixture({ throwServiceList: true, permissionResult: 2 });assert.match(f.status(), /status unavailable/);
  f.toggle();assert.equal(f.state.requests, 1);assert.equal(f.state.starts, 1);
});
