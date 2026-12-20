import { performance } from 'node:perf_hooks';
import { encodeWeartCommand } from 'health-codec/local/weart';
import { failure, freezeStructure } from './options.mjs';
import { snapshotControls, snapshotOutput, snapshotGlobal, enablingTypes } from './control-input.mjs';

const stopTypes = { force: 'stopForce', temperature: 'stopTemperature', texture: 'stopTexture' };
/** Worker-only actuator owner. All positive writes are bounded/guarded before enqueue;
 * software write receipts never become physical output/stop acknowledgements.
 */
export class WeartControlOwner {
  constructor({ policy, guard, write, notify, fatal, cancelled, clock = () => performance.now() }) {
    this.policy = snapshotControls(policy);this.guard = guard;this.write = write;this.notify = notify;this.fatal = fatal;this.cancelled = cancelled;this.clock = clock;
    this.active = undefined;this.globals = new Set();this.uncertain = false;this.closing = false;this.stopping = undefined;this.lastStop = undefined;this.lastHeartbeat = clock();this.nextCue = 0;
  }
  state() { return freezeStructure({ outputOwned: !!this.active, globalOwned: [...this.globals], uncertain: this.uncertain, physicalConfirmation: 'not-reported', ...(this.active ? { activeCue: { cueId: this.active.cueId, holdMs: this.active.holdMs, startedMonotonicMs: this.active.startedMonotonicMs } } : {}), ...(this.lastStop ? { lastStop: this.lastStop } : {}) }); }
  changed() { this.notify(this.state());this.armHeartbeat();this.armFreshness(); }
  risk() { return !!this.active || this.globals.size > 0; }
  heartbeat() {
    if (this.risk() && this.clock() - this.lastHeartbeat >= this.policy.keepaliveTimeoutMs) { this.fatal('deadline');return; }
    this.lastHeartbeat = this.clock();this.armHeartbeat();
  }
  armHeartbeat() {
    clearTimeout(this.heartbeatTimer);
    if (!this.closing && this.risk()) this.heartbeatTimer = setTimeout(() => this.fatal('deadline'), Math.max(1, this.policy.keepaliveTimeoutMs - (this.clock() - this.lastHeartbeat)));
  }
  armFreshness() {
    clearTimeout(this.freshnessTimer);
    if (!this.closing && this.risk()) this.freshnessTimer = setTimeout(() => { this.inspect();this.armFreshness(); }, Math.max(1, Math.ceil(this.guard.remaining(this.policy.maxStatusAgeMs))));
  }
  observed() { this.inspect();this.armFreshness(); }
  assertReady(output = false, commands = []) {
    if (this.closing || this.cancelled()) throw failure('closed');
    if (this.uncertain) throw failure('quarantined');
    if (!this.guard.ready || !this.guard.fresh(this.policy.maxStatusAgeMs)) throw failure('state');
    const m = this.guard.middleware.message.data;
    if (!output) return;
    if (m.status !== 'RUNNING' || m.actuationsEnabled !== true) throw failure('state');
    const d = this.guard.selectedDevice(), nodes = this.guard.policy.selected.model === 'g1' ? d.thimbles : d.nodes;
    for (const command of commands) if (!Array.isArray(nodes) || nodes.filter(n => typeof n.id === 'string' && n.id.toUpperCase() === command.point && n.connected === true).length !== 1) throw failure('unsupported');
  }
  batch(commands) {
    const rows = commands.map(c => encodeWeartCommand(c)), bytes = new Uint8Array(rows.reduce((n, b) => n + b.length, 0));
    let at = 0;for (const row of rows) { bytes.set(row, at);at += row.length; }return bytes;
  }
  async output(input) {
    const r = snapshotOutput(input, this.guard.policy.selected, this.policy);
    if (this.active || this.stopping) throw failure('busy');
    this.assertReady(true, r.commands);
    if (this.nextCue >= Number.MAX_SAFE_INTEGER) throw failure('capacity');
    const commands = r.commands.map(c => ({ ...c, handSide: this.guard.policy.selected.handSide })),
      active = { cueId: ++this.nextCue, commands, startedMonotonicMs: this.clock(), holdMs: r.holdMs };
    if (!this.risk()) this.lastHeartbeat = this.clock();
    this.active = active;this.changed();
    this.holdTimer = setTimeout(() => { void this.stop('hold-expired').catch(() => this.fatal('transport')); }, r.holdMs);
    try {
      const receipt = await this.write(this.batch(commands));
      if (this.closing) throw failure('closed');
      if (this.active !== active) throw failure(this.lastStop?.reason === 'explicit' ? 'aborted' : 'deadline');
      if (this.clock() - active.startedMonotonicMs >= r.holdMs) throw failure('deadline');
      return freezeStructure({ ...receipt, cueId: active.cueId, holdMs: r.holdMs, startedMonotonicMs: active.startedMonotonicMs, commands, physicalConfirmation: 'not-reported' });
    } catch (e) {
      const locallyStopped = this.active !== active && this.lastStop?.cueId === active.cueId && !this.uncertain;
      if (!this.closing && !locallyStopped) this.fatal(e.code ?? 'transport');throw e;
    }
  }
  stop(reason = 'explicit', timeoutMs) {
    if (this.stopping) return this.stopping;
    clearTimeout(this.holdTimer);
    const active = this.active;
    if (!active) return Promise.resolve(freezeStructure({ outcome: 'not-needed', reason, physicalConfirmation: 'not-reported' }));
    const commands = active.commands.map(c => ({ type: stopTypes[c.type], handSide: c.handSide, point: c.point }));
    const p = (async () => {
      try {
        const receipt = await this.write(this.batch(commands), timeoutMs, true);
        if (this.active === active) this.active = undefined;
        this.lastStop = freezeStructure({ ...receipt, cueId: active.cueId, outcome: 'local-stop-written', reason, stoppedMonotonicMs: this.clock(), commands, physicalConfirmation: 'not-reported' });
        this.changed();return this.lastStop;
      } catch (e) { this.uncertain = true;this.changed();if (!this.closing) this.fatal(e.code ?? 'transport');throw e; }
    })();
    this.stopping = p;
    void p.then(() => { if (this.stopping === p) this.stopping = undefined; }, () => { if (this.stopping === p) this.stopping = undefined; });
    return p;
  }
  async global(input) {
    const command = snapshotGlobal(input, this.policy);
    this.assertReady();
    if (this.active || this.stopping) throw failure('busy');
    const enabling = enablingTypes.has(command.type);
    if (enabling) { if (!this.risk()) this.lastHeartbeat = this.clock();this.globals.add(command.type);this.changed(); }
    try {
      const receipt = await this.write(this.batch([command]));
      if (this.closing) throw failure('closed');
      if (!enabling) for (const [start, stop] of enablingTypes) if (stop === command.type) this.globals.delete(start);
      this.changed();return freezeStructure({ ...receipt, command, physicalConfirmation: 'not-reported' });
    } catch (e) { if (!this.closing) this.fatal(e.code ?? 'transport');throw e; }
  }
  inspect() {
    if (!this.risk() || this.closing) return;
    if (!this.guard.fresh(this.policy.maxStatusAgeMs)) { this.fatal('state');return; }
    if (this.active) {
      try { this.assertReady(true, this.active.commands); }
      catch (e) { this.fatal(e.code); }
    }
  }
  forceUncertain() { if (this.risk()) this.uncertain = true;this.changed(); }
  async cleanup(reason, timeoutMs) {
    this.closing = true;clearTimeout(this.holdTimer);clearTimeout(this.heartbeatTimer);clearTimeout(this.freshnessTimer);
    if (['identity', 'state', 'transport', 'format', 'truncated', 'capacity', 'unsupported', 'eof'].includes(reason) && this.risk()) this.uncertain = true;
    try { await this.stop('closing', timeoutMs); } catch { this.uncertain = true; }
    if (this.globals.size) {
      const owned = [...this.globals], commands = owned.map(start => ({ type: enablingTypes.get(start), ...(start === 'RAW_DATA_ON' ? { ts: Date.now() } : {}) }));
      try { await this.write(this.batch(commands), timeoutMs, true);for (const start of owned) this.globals.delete(start); }
      catch { this.uncertain = true; }
    }
    this.changed();return this.state();
  }
}
