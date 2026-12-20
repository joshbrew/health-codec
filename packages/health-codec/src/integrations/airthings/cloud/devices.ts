import { defineHealthDevice, healthReady, healthReading } from '../../../api/index.js';
import { CloudError } from '../../../cloud/helpers.js';
import { array, object, text, fields } from './common.js';
import type { AirthingsConsumerClient, AirthingsConsumerSensor, AirthingsConsumerDevice } from './consumer.js';
import type { AirthingsBusinessClient } from './business-types.js';

/** Host-observed sensorType bindings avoid guessing Consumer sensor names. Units stay native. */
export interface AirthingsConsumerSensorBindings {
  readonly temperature: string;
  readonly pressure: string;
}
/** Familiar ambient getters with the full native client on .api. The selected serial and bindings are fixed by the host. */
export function airthingsConsumerDevice(client: AirthingsConsumerClient, serialNumber: string, bindings: AirthingsConsumerSensorBindings) {
  const serial = text(serialNumber,128), selected = fields(bindings,['temperature','pressure']);
  const temperature = text(selected.temperature,128), pressure = text(selected.pressure,128);
  if(temperature === pressure) throw new CloudError('invalid-input');
  const read = async(sensorType: string) => {
    const raw = await client.sensors({sn:[serial],pageNumber:1,unit:'metric'});
    if(raw.hasNext) throw new CloudError('capacity');
    const rows = array(raw.results ?? [],50).map(object);
    if(rows.some(r=>r.serialNumber !== serial) || rows.length > 1) throw new CloudError('protocol');
    const sensors: AirthingsConsumerSensor[] = [];
    for(const input of rows.length ? array(rows[0].sensors ?? [],256) : []) {
      if(input === null) continue;
      const value = object(input);
      if(value.sensorType !== undefined && typeof value.sensorType !== 'string'
        || value.value !== undefined && (typeof value.value !== 'number' || !Number.isFinite(value.value))
        || value.unit !== undefined && typeof value.unit !== 'string') throw new CloudError('protocol');
      if(value.sensorType === sensorType) sensors.push(input as AirthingsConsumerSensor);
    }
    return healthReading({serialNumber:serial,sensorType,present:sensors.length>0,sensors},raw);
  };
  return defineHealthDevice({
    id: 'airthings-consumer' as const, transport:'cloud', api:client, setup:()=>healthReady(client),
    getDevices:async()=>healthReading(await client.devices()),
    getProfile:async()=>{
      const raw = await client.devices();
      const devices = array(raw.devices ?? []).map(object).filter(d=>d.serialNumber === serial) as AirthingsConsumerDevice[];
      return healthReading({devices},raw);
    },
    getTemperature:()=>read(temperature), getPressure:()=>read(pressure),
  });
}
/** Business temp/pressure fields are documented. Absent values stay absent;no unsupported sensor is fabricated. */
export function airthingsBusinessDevice(client: AirthingsBusinessClient, serialNumber: string) {
  const serial = text(serialNumber,128);
  const read = async(field:'temp'|'pressure',unit:'degC'|'hPa')=>{
    const raw = await client.latestSamples({serialNumber:serial,measurementSystem:'METRIC',tempUnit:'c',pressureUnit:'hpa'});
    const data = object(raw.data), value = data[field];
    if(value !== undefined && value !== null && (typeof value !== 'number' || !Number.isFinite(value))) throw new CloudError('protocol');
    return healthReading({present:Object.hasOwn(data,field),value:value as number|null|undefined,unit},raw);
  };
  return defineHealthDevice({
    id: 'airthings-business' as const,transport:'cloud',api:client,setup:()=>healthReady(client),
    getDevices:async()=>healthReading(await client.devices()),
    getProfile:async()=>healthReading(await client.device({serialNumber:serial})),
    getTemperature:()=>read('temp','degC'),getPressure:()=>read('pressure','hPa'),
  });
}
