// Private child entry. Native ROS,interface generation and DDS callbacks never run in the application process.
import { randomUUID } from 'node:crypto';
import { decodeHaptxRosRecord } from 'health-codec/local/haptx';
import { encodeHealthWire } from 'health-codec/rpc/wire';
import { fail, haptxRosPublisherId } from './shared.mjs';
import { importNodeBackend } from '../../backends/load.mjs';
let ros, node, input, config, started = false, initialized = false, readySent = false, loadPending, initPending, closing, graphTimer, discoveryTimer;
let sequence = 0, inFlight, pendingBytes = 0, queue = [], subscriptions = [];
const publicationSequences = new Map();
const send = message => {
  if (!process.connected) return;
  process.send(message, error => { if (error) void close(); });
};
const wireLimits = () => ({ maxBytes: config.maxPendingBytes, maxNodes: 100000, maxDepth: 64 });
async function close() {
  if (closing) return closing;
  closing = Promise.resolve().then(async () => {
    clearInterval(graphTimer); clearTimeout(discoveryTimer);
    queue = []; inFlight = undefined; pendingBytes = 0;
    let clean = true;
    // Do not acknowledge cleanup while a native initialization is still in flight.
    try { await loadPending; await initPending; } catch { /* shutdown below covers partially initialized contexts too. */ }
    if (node) {
      try { node.stop(); } catch { clean = false; }
      for (const sub of subscriptions) {
        try { node.destroySubscription(sub); } catch { clean = false; }
      }
      subscriptions = [];
      try { node.destroy(); } catch { clean = false; }
    }
    if (ros) { try { await ros.shutdown(); } catch { clean = false; } }
    const receipt = { sourceId: input?.sourceId ?? 'unopened', subscriptionId: input?.subscriptionId ?? randomUUID(), subscriptionsClosed: clean, forced: !clean, initialized, nodeDestroyed: Boolean(node) && clean, runtimeShutdown: Boolean(ros) && clean };
    // IPC callback completion precedes disconnect;parent also requires actual process exit.
    if (process.connected) process.send({ type: 'closed', receipt }, () => { if (process.connected) process.disconnect(); process.exitCode = clean ? 0 : 1; });
    else process.exitCode = clean ? 0 : 1;
    return receipt;
  });
  return closing;
}
function terminal(code) {
  if (closing) return;
  send({ type: 'failed', code });
  void close();
}
function graph(topic) {
  const values = node.getPublishersInfoByTopic(topic);
  if (!Array.isArray(values) || values.length > 128) fail('capacity');
  return values.map(endpoint => ({
    topic,
    publisherId: haptxRosPublisherId(endpoint.endpoint_gid),
    messageType: endpoint.topic_type,
    // Preserve the actual graph record,including QoS,type hash,node namespace and endpoint bytes.
    native: endpoint,
  }));
}
function verifyGraph() {
  const publishers = [];
  for (const binding of input.bindings) {
    const found = graph(binding.topic);
    if (!found.length) return undefined;
    if (found.length !== 1 || found[0].publisherId !== binding.publisherId || found[0].messageType !== `haptx_interfaces/msg/${binding.type}`) fail('identity');
    publishers.push(found[0]);
  }
  return publishers;
}
function dispatch() {
  if (closing || !readySent || inFlight || !queue.length) return;
  inFlight = queue.shift();
  send({ type: 'record', bytes: inFlight.bytes });
}
function receive(binding, message, info) {
  if (closing) return;
  try {
    if (!info || haptxRosPublisherId(info.publisherGid) !== binding.publisherId) fail('identity');
    const metadata = {};
    for (const key of ['sourceTimestamp', 'receivedTimestamp', 'publicationSequenceNumber', 'receptionSequenceNumber']) {
      if (typeof info[key] !== 'bigint') fail('format');
      metadata[key] = info[key];
    }
    metadata.publisherGid = new Uint8Array(info.publisherGid);
    const previous = publicationSequences.get(binding.id), current = metadata.publicationSequenceNumber;
    // Positive RMW sequence numbers support a local consecutive-callback check. Nonpositive values mean unavailable.
    if (previous > 0n && current !== previous + 1n) fail('source');
    publicationSequences.set(binding.id, current);
    if (sequence >= Number.MAX_SAFE_INTEGER) fail('capacity');
    const observation = {
      sourceId: input.sourceId, subscriptionId: input.subscriptionId,
      bindingId: binding.id, topic: binding.topic, publisherId: binding.publisherId,
      messageType: `haptx_interfaces/msg/${binding.type}`, sequence: ++sequence,
      receivedMonotonicNs: process.hrtime.bigint(),
      message: decodeHaptxRosRecord(binding.type, message, config.decode).data,
      ros: metadata,
    };
    // Snapshot before returning native callback memory. Only the canonical health wire crosses IPC.
    const bytes = encodeHealthWire(observation, wireLimits());
    if (queue.length + (inFlight ? 1 : 0) >= config.maxPendingReadings || pendingBytes + bytes.length > config.maxPendingBytes) fail('capacity');
    pendingBytes += bytes.length;
    queue.push({ bytes, sequence: observation.sequence });
    dispatch();
  } catch (e) { terminal(['identity', 'capacity', 'source'].includes(e.code) ? e.code : 'format'); }
}
async function open(message) {
  if (started) return terminal('format');
  started = true;
  input = message.input; config = message.config;
  try {
    loadPending = (config.runtimeModule ? import(config.runtimeModule) : importNodeBackend('ros2')).then(module => (ros = module.default ?? module));
    await loadPending;
    if (!ros.MessageInfo || !ros.Node || !ros.QoS || typeof ros.init !== 'function' || typeof ros.shutdown !== 'function') fail('unsupported');
    if (closing) return;
    // Prevent application CLI flags/remapping from changing the explicit binding set.
    initPending = Promise.resolve(ros.init(undefined, ['health-codec-haptx']));
    await initPending; initialized = true;
    if (closing) return;
    node = new ros.Node(config.nodeName, config.namespace, undefined, {
      startParameterServices: false, startTypeDescriptionService: false, enableLoggerService: false, enableRosout: false,
    }, [], false);
    node.spin();
    const expires = performance.now() + config.discoveryTimeoutMs;
    const discovered = await new Promise((resolve, reject) => {
      const check = () => {
        if (closing) return reject(new Error());
        try {
          const result = input.mode === 'inspect' ? input.topics.flatMap(graph) : verifyGraph();
          const found = input.mode === 'inspect' ? input.topics.every(topic => result.some(p => p.topic === topic)) : Boolean(result);
          if (found) return resolve(result);
          if (performance.now() >= expires) return reject(Object.assign(new Error(), { code: 'deadline' }));
          discoveryTimer = setTimeout(check, 100);
        } catch (e) { reject(e); }
      };
      check();
    });
    if (closing) return;
    if (input.mode === 'inspect') {
      send({ type: 'ready', bytes: encodeHealthWire(discovered, { maxBytes: 65536, maxDepth: 32, maxNodes: 4096 }) });
      return;
    }
    for (const binding of input.bindings) {
      const q = Object.hasOwn(config.bindingQos, binding.id) ? config.bindingQos[binding.id] : config.qos;
      const qos = new ros.QoS(ros.QoS.HistoryPolicy.RMW_QOS_POLICY_HISTORY_KEEP_LAST, q.depth,
        ros.QoS.ReliabilityPolicy[q.reliability === 'reliable' ? 'RMW_QOS_POLICY_RELIABILITY_RELIABLE' : 'RMW_QOS_POLICY_RELIABILITY_BEST_EFFORT'],
        ros.QoS.DurabilityPolicy[q.durability === 'volatile' ? 'RMW_QOS_POLICY_DURABILITY_VOLATILE' : 'RMW_QOS_POLICY_DURABILITY_TRANSIENT_LOCAL']);
      const sub = node.createSubscription(`haptx_interfaces/msg/${binding.type}`, binding.topic,
        { enableTypedArray: true, serializationMode: 'default', qos },
        // Two declared parameters are essential:rclnodejs selects the MessageInfo path by callback arity.
        (message, messageInfo) => receive(binding, message, messageInfo));
      subscriptions.push(sub);
      if (closing) return;
    }
    // Queue delivery starts after readiness;this also handles synchronous test/native callbacks during subscribe.
    const descriptor = { sourceId: input.sourceId, subscriptionId: input.subscriptionId, bindings: input.bindings, backend: 'rclnodejs', publishers: discovered };
    send({ type: 'ready', bytes: encodeHealthWire(descriptor, { maxBytes: 65536, maxDepth: 32, maxNodes: 4096 }) });
    readySent = true;
    dispatch();
    graphTimer = setInterval(() => {
      try { if (!verifyGraph()) terminal('source'); } catch { terminal('identity'); }
    }, config.graphCheckIntervalMs);
  } catch (e) { terminal(e.code === 'BACKEND_MISSING' ? 'backend-missing' : ['identity', 'capacity', 'deadline', 'unsupported'].includes(e.code) ? e.code : 'source'); }
}
process.on('message', message => {
  if (message?.type === 'close') { void close(); return; }
  if (closing) return;
  if (message?.type === 'open') { void open(message); return; }
  if (message?.type === 'credit' && inFlight && message.sequence === inFlight.sequence) {
    pendingBytes -= inFlight.bytes.length; inFlight = undefined; dispatch(); return;
  }
  terminal('format');
});
process.on('disconnect', () => {
  // The owner's worker may have been terminated;its timer can no longer supervise this child.
  const deadline = setTimeout(() => process.exit(1), config?.closeTimeoutMs ?? 5000);
  void close().finally(() => clearTimeout(deadline));
});
process.on('uncaughtException', () => terminal('source'));
process.on('unhandledRejection', () => terminal('source'));
