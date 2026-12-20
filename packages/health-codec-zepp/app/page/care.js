import * as ui from '@zos/ui';
import { getDeviceInfo } from '@zos/device';
import { LocalStorage } from '@zos/storage';
import { BasePage } from '@zeppos/zml/base-page';
import { careTodayMethod, careActionMethod, validCareView, validCareAction } from '../lib/care-protocol';
import { createCareBackgroundControl } from '../lib/care-background';

Page(BasePage({
  build() {
    this.alive = true;this.loading = false;this.index = 0;this.storage = new LocalStorage();
    const width = getDeviceInfo().width, px = value => Math.round(value * width / 480);
    const text = (y, h, value, size = 22, color = 0xf3f7ff) => ui.createWidget(ui.widget.TEXT, { x: px(70), y: px(y), w: px(340), h: px(h), text: value, text_size: px(size), color, align_h: ui.align.CENTER_H, align_v: ui.align.CENTER_V, text_style: ui.text_style.WRAP });
    const button = (x, y, w, label, action, color = 0x202b40, h = 42) => ui.createWidget(ui.widget.BUTTON, { x: px(x), y: px(y), w: px(w), h: px(h), radius: px(14), text: label, text_size: px(19), color: 0xf3f7ff, normal_color: color, press_color: 0x516580, click_func: action });
    ui.createWidget(ui.widget.FILL_RECT, { x: 0, y: 0, w: width, h: width, color: 0x101524 });
    text(45, 40, 'CARE TODAY', 28, 0x7ce1bb);this.points = text(88, 30, 'Connect your care companion', 20, 0xb8a1ff);
    this.status = text(122, 38, 'Refreshing…', 17, 0x9dadc7);this.label = text(165, 27, 'YOUR NEXT STEP', 18, 0x7ce1bb);
    this.title = text(195, 66, 'Open Zepp companion settings', 25);this.detail = text(263, 45, 'Pair a watch-only care token', 17, 0x9dadc7);
    this.primary = button(80, 315, 155, 'Refresh', () => this.action());button(245, 315, 155, 'Snooze 15m', () => this.action(true));
    button(90, 367, 140, 'Previous', () => { this.index--;this.renderToday(); });button(250, 367, 140, 'Next', () => { this.index++;this.renderToday(); });
    button(120, 405, 240, 'Care reminders', () => this.background.toggle(), 0x293954, 30);
    this.background = createCareBackgroundControl(value => { if (this.alive) this.status.setProperty(ui.prop.MORE, { text: value }); });
    this.help = button(140, 439, 200, 'Ask for support', () => this.send({ kind: 'concern', wearerPid: this.view?.wearerPid, title: 'Wearer requested support', note: 'The wearer asked for a check-in from Care Today on their watch.', severity: 'needs_review' }), 0x613e59, 28);
    try { const cached = this.storage.getItem('careToday', null);if (validCareView(cached)) { this.view = cached;this.renderToday(); } } catch (_) {}
    void this.refresh();
  },
  renderToday() {
    if (!this.alive || !this.view) return;
    const items = [...this.view.tasks.map(t => ({ ...t, kind: 'task' })), ...this.view.messages.map(m => ({ ...m, kind: 'message' }))];
    this.index = items.length ? (this.index % items.length + items.length) % items.length : 0;this.item = items[this.index];
    this.points.setProperty(ui.prop.MORE, { text: this.view.points + ' points · ' + this.view.pendingPoints + ' pending' });
    this.label.setProperty(ui.prop.MORE, { text: this.item ? this.item.kind.toUpperCase() + ' ' + (this.index + 1) + ' / ' + items.length : 'YOU’RE UP TO DATE' });
    this.title.setProperty(ui.prop.MORE, { text: this.item?.title || 'No check-ins or unread messages' });
    this.detail.setProperty(ui.prop.MORE, { text: this.item?.kind === 'message' ? this.item.body : this.item ? new Date(this.item.dueAt).toLocaleTimeString() + ' · ' + this.item.points + ' points' : 'Use this time for yourself.' });
    this.primary.setProperty(ui.prop.MORE, { text: !this.item ? 'Refresh' : this.item.kind === 'message' ? 'Got it' : this.item.quickDone ? 'Done' : 'Open phone' });
  },
  async refresh() {
    if (!this.alive || this.loading) return;this.loading = true;
    try {
      const pending = this.storage.getItem('carePending', []);
      if (!Array.isArray(pending) || pending.length > 32 || pending.some(p => !validCareAction(p))) throw Error('Offline actions need review');
      for (const action of pending) {
        const ack = await this.request({ method: careActionMethod, params: action }, { timeout: 15000 });if (!this.alive) return;
        if (!ack?.accepted) throw Error(ack?.error || 'Open the phone companion');
        this.storage.setItem('carePending', this.storage.getItem('carePending', []).filter(p => p.id !== action.id));
      }
      const result = await this.request({ method: careTodayMethod }, { timeout: 15000 });if (!this.alive) return;
      if (!validCareView(result?.view)) throw Error(result?.error || 'Care host unavailable');
      this.view = result.view;this.storage.setItem('careToday', result.view);this.renderToday();
      this.status.setProperty(ui.prop.MORE, { text: result.failedCount ? 'An action needs review · open companion' : (result.cached ? 'Offline copy · ' : 'Updated ') + new Date(result.view.updatedAt).toLocaleTimeString() });
    } catch (error) { if (this.alive) this.status.setProperty(ui.prop.MORE, { text: error.message || 'Open companion to reconnect' }); }
    finally { this.loading = false; }
  },
  action(snooze = false) {
    if (!this.item) { void this.refresh();return; }
    if (this.item.kind === 'message') { if (!snooze) this.send({ kind: 'message-read', messagePid: this.item.id });return; }
    if (!snooze && !this.item.quickDone) { this.status.setProperty(ui.prop.MORE, { text: 'Provide this task’s reading or proof in Task Manager' });return; }
    this.send(snooze ? { kind: 'task-snooze', taskPid: this.item.id, planHash: this.item.planHash, minutes: 15 } : { kind: 'task-done', taskPid: this.item.id, planHash: this.item.planHash });
  },
  async send(command) {
    if (!this.alive || this.loading || !this.view) return;
    const action = { id: 'watch_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 4294967296).toString(36), createdAt: Date.now(), command };
    try {
      const rows = this.storage.getItem('carePending', []);if (!validCareAction(action) || !Array.isArray(rows) || rows.length >= 32) throw Error('Connect phone before more actions');
      this.storage.setItem('carePending', [...rows, action]);this.status.setProperty(ui.prop.MORE, { text: 'Saved on watch · sending to phone' });
      await this.refresh();
    } catch (error) { if (this.alive) this.status.setProperty(ui.prop.MORE, { text: error.message || 'Action retained for retry' }); }
  },
  onDestroy() { this.alive = false;this.background?.close(); },
}));
