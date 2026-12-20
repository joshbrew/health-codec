import * as ui from '@zos/ui';
import { getDeviceInfo } from '@zos/device';
import { BasePage } from '@zeppos/zml/base-page';
import { createSensors } from '../lib/sensors';
import { filterSnapshot, readConsent } from '../lib/consent';
import { push } from '@zos/router';
import { createForegroundSensors } from '../lib/foreground';
import { groupLiveSnapshots, splitLiveSnapshot } from '../lib/live-delivery';
import { defaultMetrics } from '../lib/metric-catalog';

const colors = { background: 0x101524, card: 0x202b40, muted: 0x9dadc7, white: 0xf3f7ff, mint: 0x7ce1bb, coral: 0xff8395, violet: 0xb8a1ff };
Page(BasePage({
  build() {
    const { width } = getDeviceInfo();
    const scale = width / 480;
    const px = n => Math.round(n * scale);
    const text = (x, y, w, h, value, size, color = colors.white) => ui.createWidget(ui.widget.TEXT, {
      x: px(x), y: px(y), w: px(w), h: px(h), text: String(value), text_size: px(size), color,
      align_h: ui.align.CENTER_H, align_v: ui.align.CENTER_V,
    });
    ui.createWidget(ui.widget.FILL_RECT, { x: 0, y: 0, w: width, h: width, color: colors.background });
    text(80, 40, 320, 30, 'LIVE SESSION', 23, colors.mint);
    ui.createWidget(ui.widget.BUTTON, { x: px(100), y: px(75), w: px(280), h: px(30), text: 'DATA & BACKGROUND ›', text_size: px(17), color: colors.muted, normal_color: colors.background, press_color: colors.card, click_func: () => {
      if (this.running || this.starting || this.cleanupNeeded) this.pauseLive();
      if (this.cleanupNeeded) return;
      push({ url: 'page/privacy' });
    } });
    this.heartText = text(90, 108, 300, 88, '--', 78, colors.coral);
    text(140, 195, 200, 26, 'HEART RATE · BPM', 19, colors.muted);
    ui.createWidget(ui.widget.FILL_RECT, { x: px(74), y: px(243), w: px(332), h: px(76), radius: px(18), color: colors.card });
    text(90, 250, 140, 24, 'STEPS', 17, colors.muted);
    text(250, 250, 140, 24, 'SLEEP', 17, colors.muted);
    this.stepsText = text(90, 274, 140, 35, '--', 28, colors.mint);
    this.sleepText = text(250, 274, 140, 35, '--', 28, colors.violet);
    this.statusText = text(62, 326, 356, 25, 'Start live sync or send once', 17, colors.muted);
    const button = (x, label, color, click) => ui.createWidget(ui.widget.BUTTON, {
      x: px(x), y: px(366), w: px(154), h: px(54), radius: px(19), text: label,
      text_size: px(21), color: colors.background, normal_color: color, press_color: colors.white, click_func: click,
    });
    this.running = false;
    this.liveGeneration = 0;
    this.foreground = createForegroundSensors();
    this.sensors = createSensors(
      value => this.heartText.setProperty(ui.prop.MORE, { text: value > 0 ? String(value) : '--' }),
      value => this.stepsText.setProperty(ui.prop.MORE, { text: String(value) }),
    );
    const showRunning = running => {
      this.toggle.setProperty(ui.prop.MORE, { text: running ? 'Pause' : 'Start sync' });
      if (!running) this.heartText.setProperty(ui.prop.MORE, { text: '--' });
    };
    this.pauseLive = () => {
      this.liveGeneration++;
      this.running = false;
      clearInterval(this.uploadTimer);
      this.uploadTimer = undefined;
      this.pendingSnapshot = undefined;
      let failed = false;
      for (const source of [this.foreground, this.sensors]) {
        try { source?.stop(); } catch (_) { failed = true; }
      }
      this.cleanupNeeded = failed;
      showRunning(failed);
      this.statusText.setProperty(ui.prop.MORE, { text: failed ? 'Retry Pause to release sensors' : 'Sensors paused' });
    };
    this.toggleLive = async () => {
      if (this.running || this.cleanupNeeded) {
        this.pauseLive();
        return;
      }
      if (this.starting) return;
      const consent = readConsent();
      if (!consent.metrics.length) {
        this.statusText.setProperty(ui.prop.MORE, { text: 'Choose data to share first' });
        return;
      }
      this.starting = true;
      const generation = ++this.liveGeneration;
      try {
        const unavailable = await this.foreground.start(consent.metrics);
        if (this.destroyed || generation !== this.liveGeneration) return;
        if (unavailable.length === consent.metrics.length) {
          this.pauseLive();
          this.statusText.setProperty(ui.prop.MORE, { text: 'Selected live sensors unavailable' });
          return;
        }
        this.sensors.start(consent.metrics);
        this.running = true;
        this.uploadTimer = setInterval(() => this.sendSnapshot(true), consent.deliverySeconds * 1000);
        showRunning(true);
        this.statusText.setProperty(ui.prop.MORE, { text: unavailable.length ? 'Some live sensors unavailable' : 'Live readings batch to the phone' });
      } catch (_) {
        if (!this.destroyed && generation === this.liveGeneration) {
          this.pauseLive();
          if (!this.cleanupNeeded) this.statusText.setProperty(ui.prop.MORE, { text: 'Could not start selected sensors' });
        }
      } finally {
        this.starting = false;
      }
    };
    this.toggle = button(77, 'Start sync', colors.mint, this.toggleLive);
    this.send = button(249, 'Send sample', colors.violet, () => this.sendSnapshot());
    const selected = readConsent().metrics;
    const initial = this.sensors.snapshot(defaultMetrics.filter(metric => selected.includes(metric)));
    const info = initial.sleep?.info;
    if (info && Number.isFinite(info.totalTime) && info.totalTime >= 0) this.sleepText.setProperty(ui.prop.MORE, { text: `${Math.floor(info.totalTime / 60)}h ${info.totalTime % 60}m` });
    if (Number.isFinite(initial.steps?.current)) this.stepsText.setProperty(ui.prop.MORE, { text: String(initial.steps.current) });
  },
  async sendSnapshot(automatic = false) {
    if (this.sending || this.destroyed || (automatic && !this.running)) return;
    const consent = readConsent();
    const { metrics } = consent;
    if (!metrics.length) { if (this.running) this.pauseLive();if (!this.cleanupNeeded) this.statusText.setProperty(ui.prop.MORE, { text: 'Choose data to share first' });return; }
    const generation = this.liveGeneration;
    this.sending = true;
    try {
      const selection = metrics.join(',');
      if (this.pendingSelection !== selection) this.pendingSnapshot = undefined;
      if (!this.pendingSnapshot) {
        const raw = this.sensors.snapshot(metrics);
        if (this.running) {
          raw.capture = 'foreground-live';
          Object.assign(raw, this.foreground.take());
          for (const [key, values] of Object.entries(this.sensors.takeUpdates())) raw[key] = { ...raw[key], ...values };
          if (raw.heartRate) {
            const batch = this.sensors.takeLive();
            if (batch.samples.length || batch.dropped) Object.assign(raw.heartRate, batch);
          }
        }
        if (!metrics.some(metric => raw[metric])) {
          this.statusText.setProperty(ui.prop.MORE, { text: 'Waiting for selected readings' });
          return;
        }
        this.pendingSnapshot = groupLiveSnapshots(splitLiveSnapshot(filterSnapshot(raw, consent)));
        this.pendingSelection = selection;
      }
      const pending = this.pendingSnapshot;
      const current = () => !this.destroyed && generation === this.liveGeneration && this.pendingSnapshot === pending;
      const selectionCurrent = () => {
        if (readConsent().metrics.join(',') === selection) return true;
        this.pauseLive();
        if (!this.cleanupNeeded) this.statusText.setProperty(ui.prop.MORE, { text: 'Selection changed · start again' });
        return false;
      };
      this.statusText.setProperty(ui.prop.MORE, { text: 'Sending to companion…' });
      let result;
      while (pending.length && this.pendingSnapshot === pending) {
        if (!current() || !selectionCurrent()) return;
        const group = pending[0];
        result = await this.request({
          method: group.length === 1 ? 'HEALTH_CODEC_SNAPSHOT' : 'HEALTH_CODEC_BATCH',
          params: group.length === 1 ? group[0] : group,
        }, { timeout: 12000 });
        if (!current() || !selectionCurrent()) return;
        if (result?.accepted !== true) break;
        pending.shift();
      }
      if (this.pendingSnapshot !== pending) return;
      if (!pending.length) this.pendingSnapshot = undefined;
      if (this.destroyed) return;
      this.statusText.setProperty(ui.prop.MORE, { text: result?.accepted === true ? result.storage === 'drive' ? 'Saved to Google Drive' : result.storage === 'queued' ? 'Queued for Google Drive' : 'Received by host' : 'Check companion pairing' });
    } catch (_) {
      if (!this.destroyed && generation === this.liveGeneration) this.statusText.setProperty(ui.prop.MORE, { text: 'Could not deliver · retry pending' });
    } finally {
      this.sending = false;
    }
  },
  onDestroy() {
    this.destroyed = true;
    this.pauseLive?.();
  },
}));
