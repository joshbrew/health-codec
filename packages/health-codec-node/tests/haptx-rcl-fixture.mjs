// Synthetic rclnodejs API double. No ROS runtime,generated driver or physical hardware.
const gid = n => [n, ...new Array(23).fill(0)];
let active;
const header = { stamp: { sec: -2, nanosec: 3 }, frame_id: 'operator' };
function sample(type) {
  const brakes = { name: ['rh_ff'], activated: [false], header };
  const tactors = { tactor_id: new Int32Array([1011]), inflation: new Float64Array([-0]), header };
  const tactor_groups = { tactor_group: ['lh_palm_top'], inflation: [0.2] };
  const pose = Object.fromEntries(['th', 'ff', 'mf', 'rf', 'lf'].map(f => [f, { header, child_frame_id: f, transform: { translation: { x: -0, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }]));
  return { ...({ HaptxState: pose, BiotacNormalized: { side: 'source', values: new Float64Array([NaN, Infinity, -0, 4, 5]), header }, FingerBrakeState: brakes, TactorState: tactors, TactorGroupState: tactor_groups, FullHandState: { brakes, tactors, tactor_groups } }[type]), fixtureExtra: { intact: true } };
}
class Node {
  constructor(name, namespace, context, options, args, globalArgs) {
    this.name = name; this.namespace = namespace; this.options = options; this.globalArgs = globalArgs;
    this.born = performance.now(); this.timers = new Set(); this.bindings = new Map(); active = this;
  }
  spin() { this.spinTimer = setInterval(() => {}, 1000); }
  stop() { clearInterval(this.spinTimer); }
  destroy() { for (const timer of this.timers) clearTimeout(timer); this.timers.clear(); }
  destroySubscription(sub) { for (const timer of sub.timers) clearTimeout(timer); }
  getPublishersInfoByTopic(topic) {
    if (this.name === 'missing' || (this.name === 'graph_loss' && performance.now() - this.born > 200)) return [];
    const type = topic.split('/').pop();
    const endpoint = { node_name: 'fixture', node_namespace: '/synthetic', topic_type: 'haptx_interfaces/msg/' + type, endpoint_gid: gid(this.name === 'graph_drift' && performance.now() - this.born > 200 ? 2 : 1), qos_profile: { depth: 8 }, fixtureNodeOptions: this.options, fixtureGlobalArgs: this.globalArgs };
    return this.name === 'ambiguous' ? [endpoint, { ...endpoint, endpoint_gid: gid(2) }] : [endpoint];
  }
  createSubscription(type, topic, options, callback) {
    if (callback.length !== 2 || options.serializationMode !== 'default' || options.enableTypedArray !== true) throw Error('Incorrect native callback options');
    const sub = { timers: [] };
    this.bindings.set(topic, { type, options });
    const emit = sequence => {
      const info = { sourceTimestamp: -1n, receivedTimestamp: 2n, publicationSequenceNumber: BigInt(sequence), receptionSequenceNumber: BigInt(sequence), publisherGid: Buffer.from(gid(this.name === 'wrong_gid' ? 2 : 1)) };
      const data = this.name === 'bad_message' ? {} : sample(type.split('/').pop());
      data.fixtureQos = options.qos.values;
      data.fixtureProcessId = process.pid;
      callback(data, this.name === 'missing_info' ? undefined : info);
      if (this.name === 'mutate') { data.fixtureExtra.intact = false; if (data.values) data.values.fill(99); }
    };
    const later = (fn, ms) => { const timer = setTimeout(fn, ms); this.timers.add(timer); sub.timers.push(timer); };
    if (this.name === 'early') emit(1);
    else if (this.name !== 'silent') later(() => {
      if (this.name === 'exit_after_ready') process.exit(7);
      if (this.name === 'burst') { for (let i = 1; i <= 20; i++) emit(i); }
      else emit(1);
    }, this.name === 'delayed' ? 200 : 30);
    if (this.name === 'gap') later(() => emit(3), 120);
    if (this.name === 'steady') for (let i = 2; i <= 4; i++) later(() => emit(i), i * 70);
    return sub;
  }
}
class QoS {
  constructor(...values) { this.values = values; }
  static HistoryPolicy = { RMW_QOS_POLICY_HISTORY_KEEP_LAST: 1 };
  static ReliabilityPolicy = { RMW_QOS_POLICY_RELIABILITY_RELIABLE: 1, RMW_QOS_POLICY_RELIABILITY_BEST_EFFORT: 2 };
  static DurabilityPolicy = { RMW_QOS_POLICY_DURABILITY_TRANSIENT_LOCAL: 1, RMW_QOS_POLICY_DURABILITY_VOLATILE: 2 };
}
export default { Node, QoS, MessageInfo: class {}, async init() {}, async shutdown() {
  if (active?.name === 'hang_close') await new Promise(() => { setInterval(() => {}, 1000); });
  if (active?.name === 'bad_close') throw new Error('NATIVE_SECRET_NEVER_FORWARDED');
} };
