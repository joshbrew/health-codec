import {Reader,flagsKnown,quantity,receipt,type Quantity,type StandardMeasurement} from './values.js';
/** Cumulative device revolutions and wrapping event-clock ticks, not host sample time or an inferred speed. */
export interface RevolutionData {readonly cumulativeRevolutions:number;readonly eventTimeTicks:number;readonly ticksPerSecond:1024|2048;}
const revolution=(r:Reader,wheel:boolean,ticksPerSecond:1024|2048):RevolutionData=>({cumulativeRevolutions:wheel?r.u32():r.u16(),eventTimeTicks:r.u16(),ticksPerSecond});
export interface CyclingSpeedCadenceReading extends StandardMeasurement {readonly kind:'cycling-speed-cadence';readonly wheel?:RevolutionData;readonly crank?:RevolutionData;}
/** CSC wheel uint32/crank uint16 counters. Event clocks wrap at uint16/1024 seconds. No circumference or cadence is guessed. */
export function decodeCyclingSpeedCadence(data:DataView,receivedTimeMs=Date.now()):CyclingSpeedCadenceReading{
  const r=new Reader(data),flags=r.u8();flagsKnown(flags,3);receipt(receivedTimeMs);
  const result:CyclingSpeedCadenceReading={kind:'cycling-speed-cadence',flags,receivedTimeMs,...(flags&1?{wheel:revolution(r,true,1024)}:{}),...(flags&2?{crank:revolution(r,false,1024)}:{})};r.end();return result;
}
export interface RunningSpeedCadenceReading extends StandardMeasurement {
  readonly kind:'running-speed-cadence';readonly speed:Quantity;readonly cadence:Quantity;readonly running:boolean;readonly strideLength?:Quantity;readonly totalDistance?:Quantity;
}
/** Native speed1/256m/s,cadence1/min,stride0.01m,distance0.1m. Optional fields stay absent rather than carrying old values forward. */
export function decodeRunningSpeedCadence(data:DataView,receivedTimeMs=Date.now()):RunningSpeedCadenceReading{
  const r=new Reader(data),flags=r.u8();flagsKnown(flags,7);receipt(receivedTimeMs);
  const result:RunningSpeedCadenceReading={kind:'running-speed-cadence',flags,receivedTimeMs,speed:quantity(r.u16(),1/256,'m/s'),cadence:quantity(r.u8(),1,'1/min'),running:Boolean(flags&4),...(flags&1?{strideLength:quantity(r.u16(),.01,'m')}:{}),...(flags&2?{totalDistance:quantity(r.u32(),.1,'m')}:{})};r.end();return result;
}
export interface CyclingPowerReading extends StandardMeasurement {
  readonly kind:'cycling-power';readonly instantaneousPower:Quantity;
  readonly pedalBalance?:Quantity;readonly pedalReference?:'left'|'unknown';readonly accumulatedTorque?:Quantity;readonly torqueSource?:'wheel'|'crank';
  readonly wheel?:RevolutionData;readonly crank?:RevolutionData;
  readonly extremeForce?:{readonly maximum:Quantity;readonly minimum:Quantity};readonly extremeTorque?:{readonly maximum:Quantity;readonly minimum:Quantity};
  readonly extremeAngles?:{readonly raw:number;readonly maximumDegrees:number;readonly minimumDegrees:number};readonly topDeadSpot?:Quantity;readonly bottomDeadSpot?:Quantity;readonly accumulatedEnergy?:Quantity;readonly offsetCompensation:boolean;
}
/** Full Cycling Power Measurement optional-field layout. Signed forces/power,1/32Nm torque and different wheel/crank clocks are retained. */
export function decodeCyclingPower(data:DataView,receivedTimeMs=Date.now()):CyclingPowerReading{
  const r=new Reader(data),flags=r.u16();flagsKnown(flags,0x1fff);receipt(receivedTimeMs);
  const result:CyclingPowerReading={kind:'cycling-power',flags,receivedTimeMs,instantaneousPower:quantity(r.i16(),1,'W'),offsetCompensation:Boolean(flags&4096),
    ...(flags&1?{pedalBalance:quantity(r.u8(),.5,'%'),pedalReference:flags&2?'left' as const:'unknown' as const}:{}),...(flags&4?{accumulatedTorque:quantity(r.u16(),1/32,'Nm'),torqueSource:flags&8?'crank' as const:'wheel' as const}:{}),
    ...(flags&16?{wheel:revolution(r,true,2048)}:{}),...(flags&32?{crank:revolution(r,false,1024)}:{}),
    ...(flags&64?{extremeForce:{maximum:quantity(r.i16(),1,'N'),minimum:quantity(r.i16(),1,'N')}}:{}),
    ...(flags&128?{extremeTorque:{maximum:quantity(r.i16(),1/32,'Nm'),minimum:quantity(r.i16(),1/32,'Nm')}}:{}),
    ...(flags&256?{extremeAngles:(()=>{const raw=r.u24();return {raw,maximumDegrees:raw&4095,minimumDegrees:raw>>>12};})()}:{}),
    ...(flags&512?{topDeadSpot:quantity(r.u16(),1,'deg')}:{}),...(flags&1024?{bottomDeadSpot:quantity(r.u16(),1,'deg')}:{}),...(flags&2048?{accumulatedEnergy:quantity(r.u16(),1,'kJ')}:{})};r.end();return result;
}
export interface SportsFeatures {readonly kind:'cycling-speed-cadence'|'running-speed-cadence'|'cycling-power';readonly supported:number;}
export function decodeCyclingSpeedCadenceFeatures(data:DataView):SportsFeatures{const r=new Reader(data),supported=r.u16();r.end();return {kind:'cycling-speed-cadence',supported};}
export function decodeRunningSpeedCadenceFeatures(data:DataView):SportsFeatures{const r=new Reader(data),supported=r.u16();r.end();return {kind:'running-speed-cadence',supported};}
export function decodeCyclingPowerFeatures(data:DataView):SportsFeatures{const r=new Reader(data),supported=r.u32();r.end();return {kind:'cycling-power',supported};}
