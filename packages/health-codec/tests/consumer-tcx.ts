import { createHealthApi } from 'health-codec/api';
import { tcxDevice, type FitnessXmlEvent, type TcxHeartRatePoint } from 'health-codec/files/tcx';
async function hints() {
  const route = createHealthApi({ route: tcxDevice({ maxBytes: 1024 * 1024 }) }).device('route');await route.start('<xml/>');
  const hr = await route.getHeartRate();if (hr.status === 'ok') { const point: TcxHeartRatePoint = hr.data.heartRate;const bpm: number = point.heartRateBpm;const time: string | undefined = point.time;const raw: FitnessXmlEvent = hr.raw;void bpm;void time;void raw; }
  for await (const event of route.stream('activity')) if (event.status === 'ok') { const raw: FitnessXmlEvent = event.data.activity;void raw; }
  for await (const raw of route.api.readTcx('<xml/>')) { const offset: number = raw.offset;void offset; }
  // @ts-expect-error No raw PPG data is inferred from a TCX route.
  route.getPpg();
  // @ts-expect-error XML time is retained as source text,not an invented UTC millisecond timestamp.
  if (hr.status === 'ok') { const epoch: number = hr.data.heartRate.time;void epoch; }
  // @ts-expect-error External grammar/entity execution is not a device option.
  tcxDevice({ allowInternalDoctype: true });
  await route.disconnect();
}
void hints;
