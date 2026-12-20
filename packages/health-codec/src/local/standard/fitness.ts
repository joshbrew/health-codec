import { Reader, receipt, flagsKnown, quantity, type Quantity, type StandardMeasurement } from './values.js';

export type FitnessMachineKind = 'indoor-bike' | 'treadmill' | 'cross-trainer' | 'rower' | 'stair-climber' | 'step-climber';
/** Explicit differences seen in deployed devices. Never guessed from packet length. */
export interface FitnessWireLayout {
  readonly resistance: 'uint8' | 'sint16-tenths';
  readonly treadmillPace: 'uint16-seconds-per-500m' | 'uint8-tenths-minutes-per-km';
  readonly treadmillMet: 'units' | 'tenths';
}
/** The dated current supplement. Select a device's documented layout explicitly. */
export const currentGssLayout: Readonly<FitnessWireLayout> = Object.freeze({ resistance: 'uint8', treadmillPace: 'uint16-seconds-per-500m', treadmillMet: 'units' });
/** Common older vendor layout; not a claim that every older machine uses it. */
export const legacyFitnessLayout: Readonly<FitnessWireLayout> = Object.freeze({ resistance: 'sint16-tenths', treadmillPace: 'uint8-tenths-minutes-per-km', treadmillMet: 'tenths' });
export type FitnessField = 'speed' | 'averageSpeed' | 'cadence' | 'averageCadence' | 'totalDistance' | 'resistance' | 'power' | 'averagePower' | 'totalEnergy' | 'energyPerHour' | 'energyPerMinute' | 'heartRate' | 'metabolicEquivalent' | 'elapsedTime' | 'remainingTime' | 'inclination' | 'rampAngle' | 'positiveElevationGain' | 'negativeElevationGain' | 'pace' | 'averagePace' | 'forceOnBelt' | 'stepsPerMinute' | 'averageStepRate' | 'strideCount' | 'strokeRate' | 'strokeCount' | 'averageStrokeRate' | 'floors' | 'stepCount';
export interface FitnessMachineReading extends StandardMeasurement {
  readonly kind: 'fitness-machine';
  readonly machine: FitnessMachineKind;
  /** A notification fragment, not necessarily a complete data record. */
  readonly moreData: boolean;
  readonly movementDirection?: 'forward' | 'backward';
  readonly fields: Readonly<Partial<Record<FitnessField, Quantity>>>;
}
export interface FitnessMachineFeatures { readonly kind: 'fitness-machine'; readonly supported: number; readonly targetSettings: number }
export function decodeFitnessMachineFeatures(data: DataView): FitnessMachineFeatures {
  const r = new Reader(data), supported = r.u32(), targetSettings = r.u32(); r.end(); return { kind: 'fitness-machine', supported, targetSettings };
}
export function validateFitnessLayout(layout: FitnessWireLayout): Readonly<FitnessWireLayout> {
  if (!layout || !['uint8', 'sint16-tenths'].includes(layout.resistance) || !['uint16-seconds-per-500m', 'uint8-tenths-minutes-per-km'].includes(layout.treadmillPace) || !['units', 'tenths'].includes(layout.treadmillMet)) throw new TypeError('An explicit supported fitness wire layout is required');
  return Object.freeze({ resistance: layout.resistance, treadmillPace: layout.treadmillPace, treadmillMet: layout.treadmillMet });
}

export function decodeFitnessMachineData(machine: FitnessMachineKind, data: DataView, layout: FitnessWireLayout, receivedTimeMs = Date.now()): FitnessMachineReading {
  validateFitnessLayout(layout); receipt(receivedTimeMs);
  const r = new Reader(data), flags = machine === 'cross-trainer' ? r.u24() : r.u16();
  const fields: Partial<Record<FitnessField, Quantity>> = {};
  const q = (key: FitnessField, raw: number, scale: number, unit: string, unavailable?: number) => { fields[key] = quantity(raw, scale, unit, unavailable); };
  const u16 = (key: FitnessField, scale: number, unit: string) => q(key, r.u16(), scale, unit);
  const power = (key: FitnessField) => q(key, r.i16(), 1, 'W');
  const resistance = () => q('resistance', layout.resistance === 'uint8' ? r.u8() : r.i16(), layout.resistance === 'uint8' ? 1 : .1, 'level');
  const energy = () => { q('totalEnergy', r.u16(), 1, 'kcal', 65535); q('energyPerHour', r.u16(), 1, 'kcal/h', 65535); q('energyPerMinute', r.u8(), 1, 'kcal/min', 255); };
  const has = (bit: number) => Boolean(flags & 2 ** bit);
  const common = (energyBit: number, metScale = .1) => {
    if (has(energyBit)) energy();
    if (has(energyBit + 1)) q('heartRate', r.u8(), 1, 'bpm', 255);
    if (has(energyBit + 2)) q('metabolicEquivalent', r.u8(), metScale, 'MET');
    if (has(energyBit + 3)) u16('elapsedTime', 1, 's');
    if (has(energyBit + 4)) u16('remainingTime', 1, 's');
  };
  const speed = () => { if (!has(0)) u16('speed', .01, 'km/h'); if (has(1)) u16('averageSpeed', .01, 'km/h'); };
  const distance = () => q('totalDistance', r.u24(), 1, 'm');
  const inclination = () => { q('inclination', r.i16(), .1, '%'); q('rampAngle', r.i16(), .1, 'deg'); };
  switch (machine) {
    case 'indoor-bike':
      flagsKnown(flags, 0x1fff); speed();
      if (has(2)) u16('cadence', .5, 'rpm'); if (has(3)) u16('averageCadence', .5, 'rpm');
      if (has(4)) distance(); if (has(5)) resistance(); if (has(6)) power('power'); if (has(7)) power('averagePower'); common(8); break;
    case 'treadmill': {
      flagsKnown(flags, 0x1fff); speed(); if (has(2)) distance(); if (has(3)) inclination();
      if (has(4)) { u16('positiveElevationGain', .1, 'm'); u16('negativeElevationGain', .1, 'm'); }
      const pace = (key: FitnessField) => layout.treadmillPace === 'uint16-seconds-per-500m' ? u16(key, 1, 's/500m') : q(key, r.u8(), .1, 'min/km');
      if (has(5)) pace('pace'); if (has(6)) pace('averagePace'); common(7, layout.treadmillMet === 'units' ? 1 : .1);
      if (has(12)) { q('forceOnBelt', r.i16(), 1, 'N'); power('power'); } break;
    }
    case 'cross-trainer':
      flagsKnown(flags, 0xffff); speed(); if (has(2)) distance();
      if (has(3)) { u16('stepsPerMinute', 1, 'steps/min'); u16('averageStepRate', 1, 'steps/min'); }
      if (has(4)) u16('strideCount', .1, 'strides');
      if (has(5)) { u16('positiveElevationGain', 1, 'm'); u16('negativeElevationGain', 1, 'm'); }
      if (has(6)) inclination(); if (has(7)) resistance(); if (has(8)) power('power'); if (has(9)) power('averagePower'); common(10); break;
    case 'rower':
      flagsKnown(flags, 0x1fff);
      if (!has(0)) { q('strokeRate', r.u8(), .5, 'strokes/min'); u16('strokeCount', 1, 'strokes'); }
      if (has(1)) q('averageStrokeRate', r.u8(), .5, 'strokes/min'); if (has(2)) distance();
      if (has(3)) u16('pace', 1, 's/500m'); if (has(4)) u16('averagePace', 1, 's/500m');
      if (has(5)) power('power'); if (has(6)) power('averagePower'); if (has(7)) resistance(); common(8); break;
    case 'stair-climber':
    case 'step-climber':
      flagsKnown(flags, machine === 'stair-climber' ? 0x3ff : 0x1ff);
      if (!has(0)) { u16('floors', 1, 'floors'); if (machine === 'step-climber') u16('stepCount', 1, 'steps'); }
      if (has(1)) u16('stepsPerMinute', 1, 'steps/min'); if (has(2)) u16('averageStepRate', 1, 'steps/min');
      if (has(3)) u16('positiveElevationGain', 1, 'm');
      if (machine === 'stair-climber' && has(4)) u16('strideCount', 1, 'strides');
      common(machine === 'stair-climber' ? 5 : 4); break;
    default: throw new TypeError('Unsupported fitness machine kind');
  }
  r.end();
  return { kind: 'fitness-machine', machine, flags, receivedTimeMs, moreData: has(0), fields,
    ...(machine === 'cross-trainer' ? { movementDirection: has(15) ? 'backward' as const : 'forward' as const } : {}) };
}

export interface FitnessRecord {
  readonly machine: FitnessMachineKind;
  readonly receivedTimeMs: number;
  readonly firstReceivedTimeMs: number;
  /** Exact independent fragments remain available, including each receipt time and flags. */
  readonly fragments: readonly FitnessMachineReading[];
  readonly fields: Readonly<Partial<Record<FitnessField, Quantity>>>;
}
/** One bounded record, no history. Throws and resets on ambiguous fragments; never fills from old records. */
export class FitnessRecordAssembler {
  private fragments: FitnessMachineReading[] = [];
  constructor(readonly maxFragments = 16, readonly maxSpanMs = 2000) {
    if (!Number.isInteger(maxFragments) || maxFragments < 2 || maxFragments > 64 || !Number.isFinite(maxSpanMs) || maxSpanMs < 1 || maxSpanMs > 10000) throw new RangeError('Invalid fitness record bounds');
  }
  reset() { this.fragments = []; }
  push(part: FitnessMachineReading): FitnessRecord | null {
    try {
      const previous = this.fragments[0], last = this.fragments.at(-1);
      if (previous && (part.machine !== previous.machine || part.receivedTimeMs < last!.receivedTimeMs || part.receivedTimeMs - previous.receivedTimeMs > this.maxSpanMs)) throw new Error('Fitness record identity or receipt span changed');
      if (this.fragments.length >= this.maxFragments) throw new RangeError('Fitness fragment budget exceeded');
      // FTMS 1.0 requires elapsed time on every fragment of a split record.
      if ((previous || part.moreData) && !part.fields.elapsedTime) throw new Error('Split fitness records require elapsed time on every fragment');
      const fields: Partial<Record<FitnessField, Quantity>> = {};
      for (const fragment of [...this.fragments, part]) {
        for (const key of Object.keys(fragment.fields) as FitnessField[]) {
          const value = fragment.fields[key]!;
          if (fields[key] && (key !== 'elapsedTime' || fields[key]!.raw !== value.raw)) throw new Error('Ambiguous duplicate fitness record field');
          fields[key] = value;
        }
      }
      if (part.moreData) { this.fragments.push(part); return null; }
      const fragments = [...this.fragments, part]; this.reset();
      return { machine: part.machine, receivedTimeMs: part.receivedTimeMs, firstReceivedTimeMs: fragments[0].receivedTimeMs, fragments, fields };
    } catch (error) { this.reset(); throw error; }
  }
}
