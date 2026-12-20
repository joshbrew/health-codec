// src/local/standard/values.ts
var specialDecimals = { 2047: "nan", 2048: "not-at-resolution", 2046: "positive-infinity", 2050: "negative-infinity", 2049: "reserved" };
function decodeSfloat16(raw) {
  if (!Number.isInteger(raw) || raw < 0 || raw > 65535) throw new RangeError("SFLOAT requires an unsigned 16-bit word");
  const mantissa = raw & 4095;
  const status = specialDecimals[mantissa];
  if (status) return { raw, value: null, status };
  const exponent = raw >> 12;
  return { raw, value: (mantissa & 2048 ? mantissa - 4096 : mantissa) * 10 ** (exponent & 8 ? exponent - 16 : exponent), status: "valid" };
}
var Reader = class {
  constructor(data) {
    this.data = data;
    if (!(data instanceof DataView) || data.byteLength > 512) throw new RangeError("Expected a GATT DataView of at most 512 bytes");
  }
  data;
  offset = 0;
  take(bytes) {
    const at = this.offset;
    if (at + bytes > this.data.byteLength) throw new RangeError("Truncated standard BLE packet");
    this.offset += bytes;
    return at;
  }
  u8() {
    return this.data.getUint8(this.take(1));
  }
  u16() {
    return this.data.getUint16(this.take(2), true);
  }
  i16() {
    return this.data.getInt16(this.take(2), true);
  }
  u24() {
    const at = this.take(3);
    return this.data.getUint16(at, true) + this.data.getUint8(at + 2) * 65536;
  }
  u32() {
    return this.data.getUint32(this.take(4), true);
  }
  sf() {
    return decodeSfloat16(this.u16());
  }
  end() {
    if (this.offset !== this.data.byteLength) throw new RangeError("Unexpected trailing standard BLE data");
  }
  date() {
    const year = this.u16(), month = this.u8(), day = this.u8(), hours = this.u8(), minutes = this.u8(), seconds = this.u8();
    if (year !== 0 && (year < 1582 || year > 9999) || month > 12 || day > 31 || hours > 23 || minutes > 59 || seconds > 59) throw new RangeError("Invalid device calendar components");
    if (month && day) {
      const leap = !year || year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
      const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      if (day > days[month - 1]) throw new RangeError("Invalid device calendar date");
    }
    return { year, month, day, hours, minutes, seconds, clock: "device-local-unspecified" };
  }
};
function receipt(value) {
  if (!Number.isFinite(value)) throw new RangeError("Invalid host receipt time");
  return value;
}
function flagsKnown(flags, mask) {
  if (flags & ~mask) throw new RangeError("Unsupported standard BLE flags; select an appropriate codec revision");
}
function quantity(raw, scale, unit, unavailable) {
  return { raw, value: raw === unavailable ? null : raw * scale, unit, status: raw === unavailable ? "unavailable" : "valid" };
}

// src/local/standard/medical.ts
function pressure(data, receivedTimeMs, intermediate) {
  const r = new Reader(data), flags = r.u8();
  flagsKnown(flags, 31);
  receipt(receivedTimeMs);
  const first = r.sf(), second = r.u16(), third = r.u16();
  const common = {
    flags,
    receivedTimeMs,
    unit: flags & 1 ? "kPa" : "mmHg",
    ...flags & 2 ? { deviceTime: r.date() } : {},
    ...flags & 4 ? { pulseRateBpm: r.sf() } : {},
    ...flags & 8 ? { deviceUserId: r.u8() } : {},
    ...flags & 16 ? { measurementStatus: r.u16() } : {}
  };
  r.end();
  return intermediate ? { ...common, kind: "cuff-pressure", cuffPressure: first, unusedCompoundWords: [second, third] } : { ...common, kind: "blood-pressure", systolic: first, diastolic: decodeSfloat16(second), meanArterial: decodeSfloat16(third) };
}
function decodeBloodPressure(data, receivedTimeMs = Date.now()) {
  return pressure(data, receivedTimeMs, false);
}
function decodeCuffPressure(data, receivedTimeMs = Date.now()) {
  return pressure(data, receivedTimeMs, true);
}
function decodeWeight(data, receivedTimeMs = Date.now()) {
  const r = new Reader(data), flags = r.u8();
  flagsKnown(flags, 15);
  receipt(receivedTimeMs);
  const imperial = Boolean(flags & 1), raw = r.u16();
  if (raw === 65535 && flags & 8) throw new RangeError("Unsuccessful weight must not contain BMI/height");
  const result = {
    kind: "weight",
    flags,
    receivedTimeMs,
    weight: quantity(raw, imperial ? 0.01 : 5e-3, imperial ? "lb" : "kg", 65535),
    ...flags & 2 ? { deviceTime: r.date() } : {},
    ...flags & 4 ? { deviceUserId: r.u8() } : {},
    ...flags & 8 ? { bmi: quantity(r.u16(), 0.1, "kg/m2"), height: quantity(r.u16(), imperial ? 0.1 : 1e-3, imperial ? "in" : "m") } : {}
  };
  r.end();
  return result;
}
var pair = (r) => ({ spo2Percent: r.sf(), pulseRateBpm: r.sf() });
function decodeOximetrySpot(data, receivedTimeMs = Date.now()) {
  const r = new Reader(data), flags = r.u8();
  flagsKnown(flags, 31);
  receipt(receivedTimeMs);
  const result = {
    kind: "oximetry-spot",
    flags,
    receivedTimeMs,
    normal: pair(r),
    deviceClockNotSet: Boolean(flags & 16),
    ...flags & 1 ? { deviceTime: r.date() } : {},
    ...flags & 2 ? { measurementStatus: r.u16() } : {},
    ...flags & 4 ? { deviceSensorStatus: r.u24() } : {},
    ...flags & 8 ? { pulseAmplitudeIndexPercent: r.sf() } : {}
  };
  r.end();
  return result;
}
function decodeOximetryContinuous(data, receivedTimeMs = Date.now()) {
  const r = new Reader(data), flags = r.u8();
  flagsKnown(flags, 31);
  receipt(receivedTimeMs);
  const result = {
    kind: "oximetry-continuous",
    flags,
    receivedTimeMs,
    normal: pair(r),
    ...flags & 1 ? { fast: pair(r) } : {},
    ...flags & 2 ? { slow: pair(r) } : {},
    ...flags & 4 ? { measurementStatus: r.u16() } : {},
    ...flags & 8 ? { deviceSensorStatus: r.u24() } : {},
    ...flags & 16 ? { pulseAmplitudeIndexPercent: r.sf() } : {}
  };
  r.end();
  return result;
}
function decodeBloodPressureFeatures(data) {
  const r = new Reader(data), supported = r.u16();
  r.end();
  return { kind: "blood-pressure", supported };
}
function decodeWeightFeatures(data) {
  const r = new Reader(data), supported = r.u32();
  r.end();
  return { kind: "weight", supported, weightResolutionCode: supported >>> 3 & 15, heightResolutionCode: supported >>> 7 & 7 };
}
function decodeOximetryFeatures(data) {
  const r = new Reader(data), supported = r.u16();
  const result = { kind: "oximetry", supported, ...supported & 1 ? { measurementStatusSupport: r.u16() } : {}, ...supported & 2 ? { deviceSensorStatusSupport: r.u24() } : {} };
  r.end();
  return result;
}

// src/local/standard/fitness.ts
var currentGssLayout = Object.freeze({ resistance: "uint8", treadmillPace: "uint16-seconds-per-500m", treadmillMet: "units" });
var legacyFitnessLayout = Object.freeze({ resistance: "sint16-tenths", treadmillPace: "uint8-tenths-minutes-per-km", treadmillMet: "tenths" });
function decodeFitnessMachineFeatures(data) {
  const r = new Reader(data), supported = r.u32(), targetSettings = r.u32();
  r.end();
  return { kind: "fitness-machine", supported, targetSettings };
}
function validateFitnessLayout(layout) {
  if (!layout || !["uint8", "sint16-tenths"].includes(layout.resistance) || !["uint16-seconds-per-500m", "uint8-tenths-minutes-per-km"].includes(layout.treadmillPace) || !["units", "tenths"].includes(layout.treadmillMet)) throw new TypeError("An explicit supported fitness wire layout is required");
  return Object.freeze({ resistance: layout.resistance, treadmillPace: layout.treadmillPace, treadmillMet: layout.treadmillMet });
}
function decodeFitnessMachineData(machine, data, layout, receivedTimeMs = Date.now()) {
  validateFitnessLayout(layout);
  receipt(receivedTimeMs);
  const r = new Reader(data), flags = machine === "cross-trainer" ? r.u24() : r.u16();
  const fields = {};
  const q = (key, raw, scale, unit, unavailable) => {
    fields[key] = quantity(raw, scale, unit, unavailable);
  };
  const u16 = (key, scale, unit) => q(key, r.u16(), scale, unit);
  const power = (key) => q(key, r.i16(), 1, "W");
  const resistance = () => q("resistance", layout.resistance === "uint8" ? r.u8() : r.i16(), layout.resistance === "uint8" ? 1 : 0.1, "level");
  const energy = () => {
    q("totalEnergy", r.u16(), 1, "kcal", 65535);
    q("energyPerHour", r.u16(), 1, "kcal/h", 65535);
    q("energyPerMinute", r.u8(), 1, "kcal/min", 255);
  };
  const has = (bit) => Boolean(flags & 2 ** bit);
  const common = (energyBit, metScale = 0.1) => {
    if (has(energyBit)) energy();
    if (has(energyBit + 1)) q("heartRate", r.u8(), 1, "bpm", 255);
    if (has(energyBit + 2)) q("metabolicEquivalent", r.u8(), metScale, "MET");
    if (has(energyBit + 3)) u16("elapsedTime", 1, "s");
    if (has(energyBit + 4)) u16("remainingTime", 1, "s");
  };
  const speed = () => {
    if (!has(0)) u16("speed", 0.01, "km/h");
    if (has(1)) u16("averageSpeed", 0.01, "km/h");
  };
  const distance = () => q("totalDistance", r.u24(), 1, "m");
  const inclination = () => {
    q("inclination", r.i16(), 0.1, "%");
    q("rampAngle", r.i16(), 0.1, "deg");
  };
  switch (machine) {
    case "indoor-bike":
      flagsKnown(flags, 8191);
      speed();
      if (has(2)) u16("cadence", 0.5, "rpm");
      if (has(3)) u16("averageCadence", 0.5, "rpm");
      if (has(4)) distance();
      if (has(5)) resistance();
      if (has(6)) power("power");
      if (has(7)) power("averagePower");
      common(8);
      break;
    case "treadmill": {
      flagsKnown(flags, 8191);
      speed();
      if (has(2)) distance();
      if (has(3)) inclination();
      if (has(4)) {
        u16("positiveElevationGain", 0.1, "m");
        u16("negativeElevationGain", 0.1, "m");
      }
      const pace = (key) => layout.treadmillPace === "uint16-seconds-per-500m" ? u16(key, 1, "s/500m") : q(key, r.u8(), 0.1, "min/km");
      if (has(5)) pace("pace");
      if (has(6)) pace("averagePace");
      common(7, layout.treadmillMet === "units" ? 1 : 0.1);
      if (has(12)) {
        q("forceOnBelt", r.i16(), 1, "N");
        power("power");
      }
      break;
    }
    case "cross-trainer":
      flagsKnown(flags, 65535);
      speed();
      if (has(2)) distance();
      if (has(3)) {
        u16("stepsPerMinute", 1, "steps/min");
        u16("averageStepRate", 1, "steps/min");
      }
      if (has(4)) u16("strideCount", 0.1, "strides");
      if (has(5)) {
        u16("positiveElevationGain", 1, "m");
        u16("negativeElevationGain", 1, "m");
      }
      if (has(6)) inclination();
      if (has(7)) resistance();
      if (has(8)) power("power");
      if (has(9)) power("averagePower");
      common(10);
      break;
    case "rower":
      flagsKnown(flags, 8191);
      if (!has(0)) {
        q("strokeRate", r.u8(), 0.5, "strokes/min");
        u16("strokeCount", 1, "strokes");
      }
      if (has(1)) q("averageStrokeRate", r.u8(), 0.5, "strokes/min");
      if (has(2)) distance();
      if (has(3)) u16("pace", 1, "s/500m");
      if (has(4)) u16("averagePace", 1, "s/500m");
      if (has(5)) power("power");
      if (has(6)) power("averagePower");
      if (has(7)) resistance();
      common(8);
      break;
    case "stair-climber":
    case "step-climber":
      flagsKnown(flags, machine === "stair-climber" ? 1023 : 511);
      if (!has(0)) {
        u16("floors", 1, "floors");
        if (machine === "step-climber") u16("stepCount", 1, "steps");
      }
      if (has(1)) u16("stepsPerMinute", 1, "steps/min");
      if (has(2)) u16("averageStepRate", 1, "steps/min");
      if (has(3)) u16("positiveElevationGain", 1, "m");
      if (machine === "stair-climber" && has(4)) u16("strideCount", 1, "strides");
      common(machine === "stair-climber" ? 5 : 4);
      break;
    default:
      throw new TypeError("Unsupported fitness machine kind");
  }
  r.end();
  return {
    kind: "fitness-machine",
    machine,
    flags,
    receivedTimeMs,
    moreData: has(0),
    fields,
    ...machine === "cross-trainer" ? { movementDirection: has(15) ? "backward" : "forward" } : {}
  };
}
var FitnessRecordAssembler = class {
  constructor(maxFragments = 16, maxSpanMs = 2e3) {
    this.maxFragments = maxFragments;
    this.maxSpanMs = maxSpanMs;
    if (!Number.isInteger(maxFragments) || maxFragments < 2 || maxFragments > 64 || !Number.isFinite(maxSpanMs) || maxSpanMs < 1 || maxSpanMs > 1e4) throw new RangeError("Invalid fitness record bounds");
  }
  maxFragments;
  maxSpanMs;
  fragments = [];
  reset() {
    this.fragments = [];
  }
  push(part) {
    try {
      const previous = this.fragments[0], last = this.fragments.at(-1);
      if (previous && (part.machine !== previous.machine || part.receivedTimeMs < last.receivedTimeMs || part.receivedTimeMs - previous.receivedTimeMs > this.maxSpanMs)) throw new Error("Fitness record identity or receipt span changed");
      if (this.fragments.length >= this.maxFragments) throw new RangeError("Fitness fragment budget exceeded");
      if ((previous || part.moreData) && !part.fields.elapsedTime) throw new Error("Split fitness records require elapsed time on every fragment");
      const fields = {};
      for (const fragment of [...this.fragments, part]) {
        for (const key of Object.keys(fragment.fields)) {
          const value = fragment.fields[key];
          if (fields[key] && (key !== "elapsedTime" || fields[key].raw !== value.raw)) throw new Error("Ambiguous duplicate fitness record field");
          fields[key] = value;
        }
      }
      if (part.moreData) {
        this.fragments.push(part);
        return null;
      }
      const fragments = [...this.fragments, part];
      this.reset();
      return { machine: part.machine, receivedTimeMs: part.receivedTimeMs, firstReceivedTimeMs: fragments[0].receivedTimeMs, fragments, fields };
    } catch (error) {
      this.reset();
      throw error;
    }
  }
};

// src/local/standard/sports.ts
var revolution = (r, wheel, ticksPerSecond) => ({ cumulativeRevolutions: wheel ? r.u32() : r.u16(), eventTimeTicks: r.u16(), ticksPerSecond });
function decodeCyclingSpeedCadence(data, receivedTimeMs = Date.now()) {
  const r = new Reader(data), flags = r.u8();
  flagsKnown(flags, 3);
  receipt(receivedTimeMs);
  const result = { kind: "cycling-speed-cadence", flags, receivedTimeMs, ...flags & 1 ? { wheel: revolution(r, true, 1024) } : {}, ...flags & 2 ? { crank: revolution(r, false, 1024) } : {} };
  r.end();
  return result;
}
function decodeRunningSpeedCadence(data, receivedTimeMs = Date.now()) {
  const r = new Reader(data), flags = r.u8();
  flagsKnown(flags, 7);
  receipt(receivedTimeMs);
  const result = { kind: "running-speed-cadence", flags, receivedTimeMs, speed: quantity(r.u16(), 1 / 256, "m/s"), cadence: quantity(r.u8(), 1, "1/min"), running: Boolean(flags & 4), ...flags & 1 ? { strideLength: quantity(r.u16(), 0.01, "m") } : {}, ...flags & 2 ? { totalDistance: quantity(r.u32(), 0.1, "m") } : {} };
  r.end();
  return result;
}
function decodeCyclingPower(data, receivedTimeMs = Date.now()) {
  const r = new Reader(data), flags = r.u16();
  flagsKnown(flags, 8191);
  receipt(receivedTimeMs);
  const result = {
    kind: "cycling-power",
    flags,
    receivedTimeMs,
    instantaneousPower: quantity(r.i16(), 1, "W"),
    offsetCompensation: Boolean(flags & 4096),
    ...flags & 1 ? { pedalBalance: quantity(r.u8(), 0.5, "%"), pedalReference: flags & 2 ? "left" : "unknown" } : {},
    ...flags & 4 ? { accumulatedTorque: quantity(r.u16(), 1 / 32, "Nm"), torqueSource: flags & 8 ? "crank" : "wheel" } : {},
    ...flags & 16 ? { wheel: revolution(r, true, 2048) } : {},
    ...flags & 32 ? { crank: revolution(r, false, 1024) } : {},
    ...flags & 64 ? { extremeForce: { maximum: quantity(r.i16(), 1, "N"), minimum: quantity(r.i16(), 1, "N") } } : {},
    ...flags & 128 ? { extremeTorque: { maximum: quantity(r.i16(), 1 / 32, "Nm"), minimum: quantity(r.i16(), 1 / 32, "Nm") } } : {},
    ...flags & 256 ? { extremeAngles: (() => {
      const raw = r.u24();
      return { raw, maximumDegrees: raw & 4095, minimumDegrees: raw >>> 12 };
    })() } : {},
    ...flags & 512 ? { topDeadSpot: quantity(r.u16(), 1, "deg") } : {},
    ...flags & 1024 ? { bottomDeadSpot: quantity(r.u16(), 1, "deg") } : {},
    ...flags & 2048 ? { accumulatedEnergy: quantity(r.u16(), 1, "kJ") } : {}
  };
  r.end();
  return result;
}
function decodeCyclingSpeedCadenceFeatures(data) {
  const r = new Reader(data), supported = r.u16();
  r.end();
  return { kind: "cycling-speed-cadence", supported };
}
function decodeRunningSpeedCadenceFeatures(data) {
  const r = new Reader(data), supported = r.u16();
  r.end();
  return { kind: "running-speed-cadence", supported };
}
function decodeCyclingPowerFeatures(data) {
  const r = new Reader(data), supported = r.u32();
  r.end();
  return { kind: "cycling-power", supported };
}

// src/local/standard/composition.ts
function decodeBodyComposition(data, layout = {}, receivedTimeMs = Date.now()) {
  if (layout.impedanceOhmsPerCount !== void 0 && layout.impedanceOhmsPerCount !== 0.01 && layout.impedanceOhmsPerCount !== 0.1) throw new TypeError("Explicit impedance scale must be0.01 or0.1Ohm/count");
  const r = new Reader(data), flags = r.u16();
  flagsKnown(flags, 8191);
  receipt(receivedTimeMs);
  const imperial = Boolean(flags & 1), mass = () => quantity(r.u16(), imperial ? 0.01 : 5e-3, imperial ? "lb" : "kg");
  const result = {
    kind: "body-composition",
    flags,
    receivedTimeMs,
    imperial,
    morePackets: Boolean(flags & 4096),
    bodyFat: quantity(r.u16(), 0.1, "%", 65535),
    ...flags & 2 ? { deviceTime: r.date() } : {},
    ...flags & 4 ? { deviceUserId: r.u8() } : {},
    ...flags & 8 ? { basalMetabolism: quantity(r.u16(), 1, "kJ") } : {},
    ...flags & 16 ? { musclePercentage: quantity(r.u16(), 0.1, "%") } : {},
    ...flags & 32 ? { muscleMass: mass() } : {},
    ...flags & 64 ? { fatFreeMass: mass() } : {},
    ...flags & 128 ? { softLeanMass: mass() } : {},
    ...flags & 256 ? { bodyWaterMass: mass() } : {},
    ...flags & 512 ? { impedance: (() => {
      const raw = r.u16();
      return { raw, value: layout.impedanceOhmsPerCount === void 0 ? null : raw * layout.impedanceOhmsPerCount, unit: "Ohm", ohmsPerCount: layout.impedanceOhmsPerCount };
    })() } : {},
    ...flags & 1024 ? { weight: mass() } : {},
    ...flags & 2048 ? { height: quantity(r.u16(), imperial ? 0.1 : 1e-3, imperial ? "in" : "m") } : {}
  };
  r.end();
  return result;
}
function decodeBodyCompositionFeatures(data) {
  const r = new Reader(data), supported = r.u32();
  r.end();
  return { kind: "body-composition", supported, weightResolutionCode: supported >>> 11 & 15, heightResolutionCode: supported >>> 15 & 7 };
}

// src/local/standard/thermometer.ts
function decodeMedFloat32(raw) {
  if (!Number.isInteger(raw) || raw < 0 || raw > 4294967295) throw new RangeError("medfloat32 requires uint32");
  const m = raw & 16777215, exp = raw >>> 24, exponent = exp & 128 ? exp - 256 : exp;
  const special = { 8388607: "nan", 8388608: "not-at-resolution", 8388606: "positive-infinity", 8388610: "negative-infinity", 8388609: "reserved" };
  const status = special[m];
  return status ? { raw, value: null, status } : { raw, value: (m & 8388608 ? m - 16777216 : m) * 10 ** exponent, status: "valid" };
}
function decodeTemperature(data, receivedTimeMs = Date.now()) {
  const r = new Reader(data), flags = r.u8();
  flagsKnown(flags, 7);
  receipt(receivedTimeMs);
  const result = { kind: "temperature", flags, receivedTimeMs, temperature: decodeMedFloat32(r.u32()), unit: flags & 1 ? "degF" : "degC", ...flags & 2 ? { deviceTime: r.date() } : {}, ...flags & 4 ? { temperatureType: r.u8() } : {} };
  r.end();
  return result;
}

// src/local/standard/glucose.ts
var tail = (r) => {
  const result = new Uint8Array(r.data.buffer, r.data.byteOffset + r.offset, r.data.byteLength - r.offset).slice();
  r.offset = r.data.byteLength;
  return result;
};
function decodeGlucose(data, receivedTimeMs = Date.now()) {
  const r = new Reader(data), flags = r.u8();
  receipt(receivedTimeMs);
  const sequenceNumber = r.u16(), baseTime = r.date(), timeOffsetMinutes = flags & 1 ? r.i16() : void 0;
  let concentration, sampleType, sampleLocation;
  if (flags & 2) {
    concentration = r.sf();
    const loc = r.u8();
    sampleType = loc & 15;
    sampleLocation = loc >>> 4;
  }
  return { kind: "glucose", flags, receivedTimeMs, sequenceNumber, baseTime, ...timeOffsetMinutes === void 0 ? {} : { timeOffsetMinutes }, ...concentration ? { concentration, sampleType, sampleLocation } : {}, unit: flags & 4 ? "mol/L" : "kg/L", ...flags & 8 ? { sensorStatus: r.u16() } : {}, contextFollows: Boolean(flags & 16), extensions: tail(r) };
}
function decodeGlucoseContext(data, receivedTimeMs = Date.now()) {
  const r = new Reader(data), flags = r.u8();
  receipt(receivedTimeMs);
  const sequenceNumber = r.u16(), extendedFlags = flags & 128 ? r.u8() : void 0;
  const carbohydrate = flags & 1 ? { id: r.u8(), quantity: r.sf(), unit: "kg" } : void 0, meal = flags & 2 ? r.u8() : void 0, th = flags & 4 ? r.u8() : void 0;
  const exercise = flags & 8 ? { seconds: r.u16(), intensityPercent: r.u8() } : void 0, medication = flags & 16 ? { id: r.u8(), quantity: r.sf(), unit: flags & 32 ? "L" : "kg" } : void 0, hba1cPercent = flags & 64 ? r.sf() : void 0;
  return { kind: "glucose-context", flags, receivedTimeMs, sequenceNumber, ...extendedFlags === void 0 ? {} : { extendedFlags }, ...carbohydrate ? { carbohydrate } : {}, ...meal === void 0 ? {} : { meal }, ...th === void 0 ? {} : { tester: th & 15, health: th >>> 4 }, ...exercise ? { exercise } : {}, ...medication ? { medication } : {}, ...hba1cPercent ? { hba1cPercent } : {}, extensions: tail(r) };
}
function decodeGlucoseFeatures(data) {
  const r = new Reader(data), supported = r.u16();
  r.end();
  return { kind: "glucose", supported };
}
function bluetoothE2eCrc(data) {
  let crc = 65535;
  for (let at = 0; at < data.byteLength; at++) {
    crc ^= data.getUint8(at);
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? crc >>> 1 ^ 33800 : crc >>> 1;
  }
  return crc;
}
function checked(data, crcRequired) {
  if (!crcRequired) return data;
  if (data.byteLength < 2) throw new RangeError("Truncated E2E CRC");
  const body = new DataView(data.buffer, data.byteOffset, data.byteLength - 2);
  if (bluetoothE2eCrc(body) !== data.getUint16(data.byteLength - 2, true)) throw new Error("Bluetooth E2E CRC mismatch");
  return body;
}
function decodeCgmFeatures(data) {
  const r = new Reader(data), supported = r.u24(), loc = r.u8(), crcRaw = r.u16();
  r.end();
  const crcSupported = Boolean(supported & 4096);
  checked(data, crcSupported);
  return { kind: "cgm", supported, sampleType: loc & 15, sampleLocation: loc >>> 4, crcSupported, crcRaw };
}
function decodeCgm(data, features, receivedTimeMs = Date.now()) {
  const all = new Reader(data);
  receipt(receivedTimeMs);
  if (!features || features.kind !== "cgm" || typeof features.crcSupported !== "boolean") throw new TypeError("Read CGM features before measurement");
  const records = [];
  while (all.offset < data.byteLength) {
    const size = data.getUint8(all.offset);
    if (size < 6) throw new RangeError("Invalid CGM record size");
    const at = all.take(size), record = new DataView(data.buffer, data.byteOffset + at, size), body = checked(record, features.crcSupported), r = new Reader(body);
    r.u8();
    const flags = r.u8(), concentration = r.sf(), timeOffsetMinutes = r.u16();
    const status = flags & 128 ? r.u8() : void 0, calibrationTemperatureStatus = flags & 64 ? r.u8() : void 0, warningStatus = flags & 32 ? r.u8() : void 0;
    const trend = flags & 1 ? r.sf() : void 0, qualityPercent = flags & 2 ? r.sf() : void 0;
    records.push({ size, flags, concentration, unit: "mg/dL", timeOffsetMinutes, ...status === void 0 ? {} : { status }, ...calibrationTemperatureStatus === void 0 ? {} : { calibrationTemperatureStatus }, ...warningStatus === void 0 ? {} : { warningStatus }, ...trend ? { trend } : {}, trendUnit: "mg/dL/min", ...qualityPercent ? { qualityPercent } : {}, ...features.crcSupported ? { crcRaw: record.getUint16(size - 2, true) } : {}, extensions: tail(r) });
  }
  if (!records.length) throw new RangeError("At least one CGM record required");
  return { kind: "cgm", receivedTimeMs, records };
}
function decodeCgmSessionStart(data, features) {
  const r = new Reader(checked(data, features.crcSupported)), deviceTime = r.date(), tz = r.u8(), timezoneRaw = tz & 128 ? tz - 256 : tz, daylightOffsetRaw = r.u8();
  r.end();
  if (timezoneRaw !== -128 && (timezoneRaw < -48 || timezoneRaw > 56)) throw new RangeError("Invalid CGM timezone");
  return { deviceTime, timezoneQuarterHours: timezoneRaw === -128 ? null : timezoneRaw, timezoneRaw, daylightOffsetRaw };
}
function decodeCgmStatus(data, features) {
  const r = new Reader(checked(data, features.crcSupported)), timeOffsetMinutes = r.u16(), status = r.u8(), calibrationTemperatureStatus = r.u8(), warningStatus = r.u8();
  r.end();
  return { timeOffsetMinutes, status, calibrationTemperatureStatus, warningStatus };
}
function decodeCgmRunTime(data, features) {
  const r = new Reader(checked(data, features.crcSupported)), minutes = r.u16();
  r.end();
  return { minutes };
}

// src/local/standard/profiles.ts
var uuid = (value) => `0000${value}-0000-1000-8000-00805f9b34fb`;
var bpFeature = Object.freeze({ characteristic: uuid("2a49"), decode: decodeBloodPressureFeatures });
var oxFeature = Object.freeze({ characteristic: uuid("2a60"), decode: decodeOximetryFeatures });
var fitnessFeature = Object.freeze({ characteristic: uuid("2acc"), decode: decodeFitnessMachineFeatures });
var standardBleProfiles = Object.freeze({
  bloodPressure: Object.freeze({ id: "blood-pressure", service: uuid("1810"), characteristic: uuid("2a35"), delivery: "indicate", decode: decodeBloodPressure, feature: bpFeature }),
  cuffPressure: Object.freeze({ id: "cuff-pressure", service: uuid("1810"), characteristic: uuid("2a36"), delivery: "notify", decode: decodeCuffPressure, feature: bpFeature }),
  weight: Object.freeze({ id: "weight", service: uuid("181d"), characteristic: uuid("2a9d"), delivery: "indicate", decode: decodeWeight, feature: Object.freeze({ characteristic: uuid("2a9e"), decode: decodeWeightFeatures }) }),
  oximetrySpot: Object.freeze({ id: "oximetry-spot", service: uuid("1822"), characteristic: uuid("2a5e"), delivery: "indicate", decode: decodeOximetrySpot, feature: oxFeature }),
  oximetryContinuous: Object.freeze({ id: "oximetry-continuous", service: uuid("1822"), characteristic: uuid("2a5f"), delivery: "notify", decode: decodeOximetryContinuous, feature: oxFeature })
});
var glucoseFeature = Object.freeze({ characteristic: uuid("2a51"), decode: decodeGlucoseFeatures });
var standardSensorProfiles = Object.freeze({
  cyclingPower: Object.freeze({ id: "cycling-power", service: uuid("1818"), characteristic: uuid("2a63"), delivery: "notify", decode: decodeCyclingPower, feature: { characteristic: uuid("2a65"), decode: decodeCyclingPowerFeatures } }),
  cyclingSpeedCadence: Object.freeze({ id: "cycling-speed-cadence", service: uuid("1816"), characteristic: uuid("2a5b"), delivery: "notify", decode: decodeCyclingSpeedCadence, feature: { characteristic: uuid("2a5c"), decode: decodeCyclingSpeedCadenceFeatures } }),
  runningSpeedCadence: Object.freeze({ id: "running-speed-cadence", service: uuid("1814"), characteristic: uuid("2a53"), delivery: "notify", decode: decodeRunningSpeedCadence, feature: { characteristic: uuid("2a54"), decode: decodeRunningSpeedCadenceFeatures } }),
  temperature: Object.freeze({ id: "temperature", service: uuid("1809"), characteristic: uuid("2a1c"), delivery: "indicate", decode: decodeTemperature }),
  intermediateTemperature: Object.freeze({ id: "intermediate-temperature", service: uuid("1809"), characteristic: uuid("2a1e"), delivery: "notify", decode: decodeTemperature }),
  glucose: Object.freeze({ id: "glucose", service: uuid("1808"), characteristic: uuid("2a18"), delivery: "notify", decode: decodeGlucose, feature: glucoseFeature, recordAccess: uuid("2a52") }),
  glucoseContext: Object.freeze({ id: "glucose-context", service: uuid("1808"), characteristic: uuid("2a34"), delivery: "notify", decode: decodeGlucoseContext, feature: glucoseFeature, recordAccess: uuid("2a52") }),
  cgm: Object.freeze({ id: "cgm", service: uuid("181f"), characteristic: uuid("2aa7"), delivery: "notify", decode: (data, time, features) => {
    if (features?.kind !== "cgm") throw new Error("Read CGM features before measurement");
    return decodeCgm(data, features, time);
  }, feature: { characteristic: uuid("2aa8"), decode: decodeCgmFeatures }, recordAccess: uuid("2a52") })
});
function createBodyCompositionProfile(layout = {}) {
  const selected = Object.freeze({ ...layout });
  if (selected.impedanceOhmsPerCount !== void 0 && selected.impedanceOhmsPerCount !== 0.01 && selected.impedanceOhmsPerCount !== 0.1) throw new TypeError("Invalid impedance scale");
  return Object.freeze({ id: "body-composition", service: uuid("181b"), characteristic: uuid("2a9c"), delivery: "indicate", decode: (data, time) => decodeBodyComposition(data, selected, time), feature: Object.freeze({ characteristic: uuid("2a9b"), decode: decodeBodyCompositionFeatures }) });
}
function createFitnessMachineProfile(machine, layout) {
  const selected = validateFitnessLayout(layout);
  const characteristic = { "treadmill": "2acd", "cross-trainer": "2ace", "step-climber": "2acf", "stair-climber": "2ad0", "rower": "2ad1", "indoor-bike": "2ad2" }[machine];
  if (!characteristic) throw new TypeError("Unsupported fitness machine kind");
  return Object.freeze({ id: machine, service: uuid("1826"), characteristic: uuid(characteristic), delivery: "notify", decode: (data, time) => decodeFitnessMachineData(machine, data, selected, time), feature: fitnessFeature });
}

// src/local/standard/index.ts
export * from "./client.js";

// src/local/standard/records.ts
var word = (n) => {
  if (!Number.isSafeInteger(n) || n < 0 || n > 65535) throw new RangeError("Record filter must be uint16");
  return n;
};
function encodeRecordAccessQuery(query) {
  if (!query || !["records", "count"].includes(query.mode)) throw new TypeError("Read-only record query required");
  const op = query.mode === "records" ? 1 : 4, operator = query.operator ?? "all";
  if (["all", "first", "last"].includes(operator)) return Uint8Array.of(op, operator === "all" ? 1 : operator === "first" ? 5 : 6);
  const values = operator === "within" ? [word(query.minimum), word(query.maximum)] : ["less-or-equal", "greater-or-equal"].includes(operator) ? [word(query.value)] : (() => {
    throw new TypeError("Invalid record operator");
  })();
  if (values.length === 2 && values[0] > values[1]) throw new RangeError("Record interval is reversed");
  const bytes = new Uint8Array(3 + values.length * 2), view = new DataView(bytes.buffer);
  bytes[0] = op;
  bytes[1] = operator === "within" ? 4 : operator === "less-or-equal" ? 2 : 3;
  bytes[2] = 1;
  values.forEach((v, i) => view.setUint16(3 + i * 2, v, true));
  return bytes;
}
function decodeRecordAccessResponse(data) {
  const r = new Reader(data), opcode = r.u8(), operator = r.u8();
  if (operator !== 0) throw new Error("Invalid record response operator");
  if (opcode === 5) {
    const count = r.u16();
    r.end();
    return { opcode, operator, count };
  }
  if (opcode === 6) {
    const requestedOpcode = r.u8(), responseCode = r.u8();
    r.end();
    return { opcode, operator, requestedOpcode, responseCode };
  }
  throw new Error("Unsupported record response opcode");
}
export {
  FitnessRecordAssembler,
  bluetoothE2eCrc,
  createBodyCompositionProfile,
  createFitnessMachineProfile,
  currentGssLayout,
  decodeBloodPressure,
  decodeBloodPressureFeatures,
  decodeBodyComposition,
  decodeBodyCompositionFeatures,
  decodeCgm,
  decodeCgmFeatures,
  decodeCgmRunTime,
  decodeCgmSessionStart,
  decodeCgmStatus,
  decodeCuffPressure,
  decodeCyclingPower,
  decodeCyclingPowerFeatures,
  decodeCyclingSpeedCadence,
  decodeCyclingSpeedCadenceFeatures,
  decodeFitnessMachineData,
  decodeFitnessMachineFeatures,
  decodeGlucose,
  decodeGlucoseContext,
  decodeGlucoseFeatures,
  decodeMedFloat32,
  decodeOximetryContinuous,
  decodeOximetryFeatures,
  decodeOximetrySpot,
  decodeRecordAccessResponse,
  decodeRunningSpeedCadence,
  decodeRunningSpeedCadenceFeatures,
  decodeSfloat16,
  decodeTemperature,
  decodeWeight,
  decodeWeightFeatures,
  encodeRecordAccessQuery,
  legacyFitnessLayout,
  standardBleProfiles,
  standardSensorProfiles,
  validateFitnessLayout
};
