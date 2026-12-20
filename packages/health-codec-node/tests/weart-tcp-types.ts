import { connectWeartTcp, WeartTcpError } from 'health-codec-node/weart';
import type { WeartTcpBatch, WeartQueryReceipt, WeartTcpClose, WeartTcpConnection } from 'health-codec-node/weart';
async function example() {
  const c: WeartTcpConnection = await connectWeartTcp({ source: { targetUserId: 'u', connectionId: 'c', deviceId: 'endpoint' } });
  const r: WeartQueryReceipt = await c.sendQuery({ type: 'DEVICES_GET_STATUS', ts: Date.now() });
  const raw: WeartTcpBatch | null = await c.read();
  if (raw) for (const f of raw.frames) {
    if (f.message.known && f.message.format === 'json' && f.message.type === 'RAW_DATA_TD_PRO') {
      const x: number | undefined = f.message.data.pinky?.accelerometer?.x;
      void x;
    }
  }
  // @ts-expect-error raw feed switches are global controls,not status queries
  c.sendQuery({ type: 'RAW_DATA_ON', ts: 1 });
  // @ts-expect-error no arbitrary writes or native output commands on the read/query owner
  c.write(new Uint8Array());
  // @ts-expect-error actor callbacks are installed by the caller's pipeline,not serialized as worker options
  connectWeartTcp({ source: c.source, onData() {} });
  const closed: WeartTcpClose = await c.close();
  const ack: 'local-tcp-write-only' = r.acknowledgement;
  void closed; void ack;
}
const e: WeartTcpError = new WeartTcpError('aborted');
void example; void e;
