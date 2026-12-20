import { createSensors } from '../app/lib/sensors.js';
import { createCarePhone } from '../app/lib/care-phone.js';
import { validCareView, type CareTodayView } from '../app/lib/care-protocol.js';
const carePhone = createCarePhone({ storage: { getItem: () => null, setItem: () => {} }, fetch: async () => ({ status: 503 }), publish: () => {} });
carePhone.enqueue({ id: 'typed_watch_action', createdAt: Date.now(), command: { kind: 'task-snooze', taskPid: 'task', planHash: 'a'.repeat(64), minutes: 15 } });
// @ts-expect-error Watch pairing cannot approve points or create invitations.
carePhone.enqueue({ id: 'typed_watch_action', createdAt: Date.now(), command: { kind: 'points-review' } });
const unknownCareView: unknown = {};
if (validCareView(unknownCareView)) { const view: CareTodayView = unknownCareView;view.tasks[0]?.planHash.toLowerCase(); }
import type { HeartRate, Step, Sleep } from '@zos/sensor';
import type { ZeppSnapshot } from '../lib/data.mjs';
import { createWatchOutbox } from '../app/lib/watch-outbox.js';
import { receiptFor, readBackgroundPacket, type BackgroundPacket, type BackgroundReceipt } from '../app/lib/background-protocol.js';

const watchOutbox = createWatchOutbox({ store: { load: () => null, save: (_text: string) => true }, metrics: ['steps', 'sleep'] });
const backgroundPacket: BackgroundPacket | null = watchOutbox.peek();
const receipt: BackgroundReceipt = receiptFor('capture-id');
const rawPacket: BackgroundPacket = readBackgroundPacket({ packetId: 'capture-id', payload: {} });
watchOutbox.restrict(['steps'], 1);watchOutbox.acknowledge(receipt);watchOutbox.checkpoint();
// @ts-expect-error High-power live sensors do not belong to the background spool selection.
watchOutbox.restrict(['accelerometer']);
// @ts-expect-error Native payloads use the canonical snapshot shape.
watchOutbox.capture([{ steps: { current: 0 } }], ['steps']);
// @ts-expect-error Durable receipt vocabulary has one accepted storage state.
const falseReceipt: BackgroundReceipt = { packetId: 'capture-id', accepted: true, storage: 'memory' };
void backgroundPacket;void rawPacket;void falseReceipt;

const sensors = createSensors(bpm => { const value: number = bpm;void value; }, count => { const value: number = count;void value; });
const heart: HeartRate = sensors.api.heartRate;
const steps: Step = sensors.api.steps;
const sleep: Sleep = sensors.api.sleep;
const nativeHistory: number[] = sensors.api.heartRate.getToday();
const sleeping: number = sensors.api.sleep.getSleepingStatus();
const raw: ZeppSnapshot = sensors.snapshot(['heartRate', 'steps', 'sleep', 'battery']);
const point: { observedAt: number; bpm: number } | undefined = sensors.takeLive().samples[0];
sensors.start(['steps']);sensors.stop();
// @ts-expect-error Native handles retain their sensor-specific method vocabulary.
sensors.api.steps.getSleepingStatus();
// @ts-expect-error Native history has a numeric sample element type.
const invalidHistory: string[] = sensors.api.heartRate.getToday();
// @ts-expect-error Selection uses the canonical metric names.
sensors.start(['madeUpSensor']);
// @ts-expect-error Live callback values are numeric, not arbitrary.
createSensors((bpm: string) => {}, () => {});
void heart;void steps;void sleep;void nativeHistory;void sleeping;void raw;void point;void invalidHistory;
