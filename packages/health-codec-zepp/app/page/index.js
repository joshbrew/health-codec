import * as ui from '@zos/ui';
import { getDeviceInfo } from '@zos/device';
import { push } from '@zos/router';
import { createSensors } from '../lib/sensors';
import { createBackgroundControl } from '../lib/background';
import { readConsent } from '../lib/consent';
import { defaultMetrics } from '../lib/metric-catalog';

const colors = { background: 0x101524, card: 0x202b40, muted: 0x9dadc7, white: 0xf3f7ff, mint: 0x7ce1bb, coral: 0xff8395, violet: 0xb8a1ff };

Page({
  build() {
    const { width } = getDeviceInfo();
    const px = value => Math.round(value * width / 480);
    const text = (x, y, w, h, value, size, color = colors.white) => ui.createWidget(ui.widget.TEXT, {
      x: px(x), y: px(y), w: px(w), h: px(h), text: String(value), text_size: px(size), color,
      align_h: ui.align.CENTER_H, align_v: ui.align.CENTER_V,
    });
    const button = (y, title, action, primary = false) => ui.createWidget(ui.widget.BUTTON, {
      x: px(90), y: px(y), w: px(300), h: px(primary ? 58 : 38), radius: px(18),
      text: title, text_size: px(primary ? 24 : 19),
      color: primary ? colors.background : colors.white,
      normal_color: primary ? colors.mint : colors.card,
      press_color: colors.white, click_func: action,
    });
    ui.createWidget(ui.widget.FILL_RECT, { x: 0, y: 0, w: width, h: width, color: colors.background });
    ui.createWidget(ui.widget.BUTTON, { x: px(120), y: px(40), w: px(240), h: px(34), text: 'CARE TODAY ›', text_size: px(22), color: colors.mint, normal_color: colors.background, press_color: colors.card, click_func: () => push({ url: 'page/care' }) });
    this.heading = text(50, 91, 380, 48, 'Watch sync', 35);
    this.status = text(50, 143, 380, 35, 'Start once, then use your watch', 18, colors.muted);
    ui.createWidget(ui.widget.FILL_RECT, { x: px(60), y: px(195), w: px(360), h: px(80), radius: px(18), color: colors.card });
    this.values = [
      text(70, 202, 110, 34, '--', 27, colors.coral),
      text(185, 202, 110, 34, '--', 27, colors.mint),
      text(300, 202, 110, 34, '--', 27, colors.violet),
    ];
    text(70, 240, 110, 23, 'Last HR', 16, colors.muted);
    text(185, 240, 110, 23, 'Steps', 16, colors.muted);
    text(300, 240, 110, 23, 'Sleep', 16, colors.muted);
    const refresh = state => {
      const running = state.running === true && state.enabled;
      this.heading.setProperty(ui.prop.MORE, { text: running ? 'Sync is running' : state.enabled ? 'Resume watch sync' : 'Watch sync' });
      this.toggle.setProperty(ui.prop.MORE, { text: state.running === true ? 'Pause sync' : state.enabled ? 'Resume sync' : 'Start syncing' });
      this.status.setProperty(ui.prop.MORE, {
        text: running ? 'Every ' + state.intervalMinutes + ' min · safe to leave' :
          state.running === null ? 'Check background permission to start' : 'Start once, then use your watch',
      });
    };
    this.background = createBackgroundControl(
      value => this.status.setProperty(ui.prop.MORE, { text: value }),
      refresh,
    );
    this.toggle = button(302, 'Start syncing', () => this.background.toggle(), true);
    button(373, 'Sensors & schedule', () => push({ url: 'page/privacy' }));
    button(418, 'Live sensor session', () => push({ url: 'page/live' }));
    refresh(this.background.state());
    this.sensors = createSensors(() => {}, () => {});
    try {
      const selected = readConsent().metrics;
      const snapshot = this.sensors.snapshot(defaultMetrics.filter(metric => selected.includes(metric)));
      const heart = snapshot.heartRate?.last;
      const steps = snapshot.steps?.current;
      const minutes = snapshot.sleep?.info?.totalTime;
      this.values[0].setProperty(ui.prop.MORE, { text: Number.isFinite(heart) && heart > 0 ? String(heart) : '--' });
      this.values[1].setProperty(ui.prop.MORE, { text: Number.isFinite(steps) ? String(steps) : '--' });
      this.values[2].setProperty(ui.prop.MORE, { text: Number.isFinite(minutes) ? Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm' : '--' });
    } catch (_) { /* Missing permission leaves the preview empty. */ }
  },
  onDestroy() {
    this.background?.close();
    this.sensors?.stop();
  },
});
