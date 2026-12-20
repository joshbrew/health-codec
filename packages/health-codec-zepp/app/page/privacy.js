import * as ui from '@zos/ui';
import { getDeviceInfo } from '@zos/device';
import { readConsent, writeConsent } from '../lib/consent';
import { backgroundMinutes, deliverySeconds, metricChoices, isPassiveMetric } from '../lib/metric-catalog';

import { createBackgroundControl, serviceRunning } from '../lib/background';

Page({
  build() {
    const { width } = getDeviceInfo(), px = value => Math.round(value * width / 480);
    const label = (y, text, color = 0xf3f7ff) => ui.createWidget(ui.widget.TEXT, { x: px(55), y: px(y), w: px(370), h: px(30), text, text_size: px(21), color, align_h: ui.align.CENTER_H });
    label(38, 'SENSORS & SCHEDULE', 0x7ce1bb);
    const running = serviceRunning();
    this.status = label(78, running === null ? 'Background status unavailable' : running ? 'Background is running' : 'Background is off', 0x9dadc7);
    this.background = createBackgroundControl(text => this.status.setProperty(ui.prop.MORE, { text }));
    this.buttons = [];
    let group = 0;
    const groups = Math.ceil(metricChoices.length / 3);
    const render = () => this.buttons.forEach((button, index) => {
      const choice = metricChoices[group * 3 + index];
      const text = choice ? `${readConsent().metrics.includes(choice[0]) ? '✓' : '○'} ${choice[1]}` : '—';
      button.setProperty(ui.prop.MORE, { text });
    });
    for (let index = 0; index < 3; index++) {
      const options = { x: px(84), y: px(121 + index * 54), w: px(312), h: px(45), radius: px(14), text_size: px(21), color: 0xf3f7ff, normal_color: 0x202b40, press_color: 0x344764 };
      const button = ui.createWidget(ui.widget.BUTTON, { ...options, text: '', click_func: () => {
        const choice = metricChoices[group * 3 + index];
        if (!choice) return;
        const [metric] = choice;
        const consent = readConsent(), selected = consent.metrics.includes(metric);
        const metrics = selected ? consent.metrics.filter(key => key !== metric) : [...consent.metrics, metric];
        const hasPassive = metrics.some(isPassiveMetric);
        writeConsent({ metrics, ...(hasPassive ? {} : { enabled: false }) });
        if (!hasPassive) this.background.selectionChanged();
        render();
      } });this.buttons.push(button);
    }
    render();
    const smallButton = (y, text, action) => ui.createWidget(ui.widget.BUTTON, {
      x: px(95), y: px(y), w: px(290), h: px(36), radius: px(12), text_size: px(18),
      color: 0xf3f7ff, normal_color: 0x202b40, press_color: 0x344764, text, click_func: action,
    });
    const browse = smallButton(282, `Sensors 1 / ${groups} ›`, () => {
      group = (group + 1) % groups;
      browse.setProperty(ui.prop.MORE, { text: `Sensors ${group + 1} / ${groups} ›` });
      render();
    });
    const cycle = (y, field, values, describe) => {
      const button = smallButton(y, describe(readConsent()[field]), () => {
        const index = values.indexOf(readConsent()[field]);
        const next = values[(index + 1) % values.length];
        writeConsent({ [field]: next });
        button.setProperty(ui.prop.MORE, { text: describe(next) });
      });
    };
    cycle(323, 'deliverySeconds', deliverySeconds, value => `Live batch · ${value ?? 60}s`);
    cycle(364, 'intervalMinutes', backgroundMinutes, value => `Background · ${value ?? 1}m`);
    const options = { x: px(117), y: px(405), w: px(246), h: px(40), radius: px(17), text_size: px(18), color: 0x101524, normal_color: 0x7ce1bb, press_color: 0xffffff };
    this.toggle = ui.createWidget(ui.widget.BUTTON, { ...options, text: 'Start / pause sync', click_func: () => this.background.toggle() });
  },
  onDestroy() { this.background.close(); },
});
