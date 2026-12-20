import type { HealthMetric, HealthProvider } from './types.js';
const catalog = {
  heartRate: { unit: 'bpm', healthkit: 'HKQuantityTypeIdentifierHeartRate', healthConnect: 'HeartRateRecord' },
  restingHeartRate: { unit: 'bpm', healthkit: 'HKQuantityTypeIdentifierRestingHeartRate', healthConnect: 'RestingHeartRateRecord' },
  steps: { unit: 'count', healthkit: 'HKQuantityTypeIdentifierStepCount', healthConnect: 'StepsRecord' },
  activeEnergy: { unit: 'kcal', healthkit: 'HKQuantityTypeIdentifierActiveEnergyBurned', healthConnect: 'ActiveCaloriesBurnedRecord' },
  bodyMass: { unit: 'kg', healthkit: 'HKQuantityTypeIdentifierBodyMass', healthConnect: 'WeightRecord' },
  sleep: { unit: 'stage', healthkit: 'HKCategoryTypeIdentifierSleepAnalysis', healthConnect: 'SleepSessionRecord' },
  bloodOxygen: { unit: '%', healthkit: 'HKQuantityTypeIdentifierOxygenSaturation', healthConnect: 'OxygenSaturationRecord' },
  respiratoryRate: { unit: 'breaths/min', healthkit: 'HKQuantityTypeIdentifierRespiratoryRate', healthConnect: 'RespiratoryRateRecord' },
  hrvSdnn: { unit: 'ms', healthkit: 'HKQuantityTypeIdentifierHeartRateVariabilitySDNN', healthConnect: null },
  hrvRmssd: { unit: 'ms', healthkit: null, healthConnect: 'HeartRateVariabilityRmssdRecord' },
  totalEnergy:{unit:'kcal',healthkit:null,healthConnect:'TotalCaloriesBurnedRecord'},
  basalEnergy:{unit:'kcal',healthkit:'HKQuantityTypeIdentifierBasalEnergyBurned',healthConnect:null},
  basalMetabolicRate:{unit:'W',healthkit:null,healthConnect:'BasalMetabolicRateRecord'},
  height:{unit:'m',healthkit:'HKQuantityTypeIdentifierHeight',healthConnect:'HeightRecord'},
  bodyFat:{unit:'%',healthkit:'HKQuantityTypeIdentifierBodyFatPercentage',healthConnect:'BodyFatRecord'},
  leanBodyMass:{unit:'kg',healthkit:'HKQuantityTypeIdentifierLeanBodyMass',healthConnect:'LeanBodyMassRecord'},
  boneMass:{unit:'kg',healthkit:null,healthConnect:'BoneMassRecord'},
  bodyWaterMass:{unit:'kg',healthkit:null,healthConnect:'BodyWaterMassRecord'},
  bodyTemperature:{unit:'degC',healthkit:'HKQuantityTypeIdentifierBodyTemperature',healthConnect:'BodyTemperatureRecord'},
  basalBodyTemperature:{unit:'degC',healthkit:'HKQuantityTypeIdentifierBasalBodyTemperature',healthConnect:'BasalBodyTemperatureRecord'},
  skinTemperature:{unit:'degC',healthkit:null,healthConnect:'SkinTemperatureRecord'},
  bloodGlucose:{unit:'mg/dL',healthkit:'HKQuantityTypeIdentifierBloodGlucose',healthConnect:'BloodGlucoseRecord'},
  hydration:{unit:'L',healthkit:'HKQuantityTypeIdentifierDietaryWater',healthConnect:'HydrationRecord'},
  distance:{unit:'m',healthkit:'HKQuantityTypeIdentifierDistanceWalkingRunning',healthConnect:'DistanceRecord'},
  cyclingDistance:{unit:'m',healthkit:'HKQuantityTypeIdentifierDistanceCycling',healthConnect:null},
  swimmingDistance:{unit:'m',healthkit:'HKQuantityTypeIdentifierDistanceSwimming',healthConnect:null},
  elevationGained:{unit:'m',healthkit:null,healthConnect:'ElevationGainedRecord'},
  floorsClimbed:{unit:'count',healthkit:'HKQuantityTypeIdentifierFlightsClimbed',healthConnect:'FloorsClimbedRecord'},
  vo2Max:{unit:'mL/kg/min',healthkit:'HKQuantityTypeIdentifierVO2Max',healthConnect:'Vo2MaxRecord'},
  power:{unit:'W',healthkit:'HKQuantityTypeIdentifierCyclingPower',healthConnect:'PowerRecord'},
  speed:{unit:'m/s',healthkit:'HKQuantityTypeIdentifierWalkingSpeed',healthConnect:'SpeedRecord'},
  stepsCadence:{unit:'1/min',healthkit:null,healthConnect:'StepsCadenceRecord'},
  cyclingCadence:{unit:'1/min',healthkit:null,healthConnect:'CyclingPedalingCadenceRecord'},
  wheelchairPushes:{unit:'count',healthkit:'HKQuantityTypeIdentifierPushCount',healthConnect:'WheelchairPushesRecord'},
  nutrition:{unit:'nutrients',healthkit:'HKCorrelationTypeIdentifierFood',healthConnect:'NutritionRecord'},
  bloodPressure:{unit:'mmHg',healthkit:'HKCorrelationTypeIdentifierBloodPressure',healthConnect:'BloodPressureRecord'},
  exercise:{unit:'session',healthkit:'HKWorkoutTypeIdentifier',healthConnect:'ExerciseSessionRecord'},
} as const;
for (const definition of Object.values(catalog)) Object.freeze(definition);
const dietaryIdentifiers:Partial<Record<import('./types.js').NutritionNutrient,string>>={energy:'DietaryEnergyConsumed',biotin:'DietaryBiotin',caffeine:'DietaryCaffeine',calcium:'DietaryCalcium',chloride:'DietaryChloride',cholesterol:'DietaryCholesterol',chromium:'DietaryChromium',copper:'DietaryCopper',dietaryFiber:'DietaryFiber',folate:'DietaryFolate',iodine:'DietaryIodine',iron:'DietaryIron',magnesium:'DietaryMagnesium',manganese:'DietaryManganese',molybdenum:'DietaryMolybdenum',monounsaturatedFat:'DietaryFatMonounsaturated',niacin:'DietaryNiacin',pantothenicAcid:'DietaryPantothenicAcid',phosphorus:'DietaryPhosphorus',polyunsaturatedFat:'DietaryFatPolyunsaturated',potassium:'DietaryPotassium',protein:'DietaryProtein',riboflavin:'DietaryRiboflavin',saturatedFat:'DietaryFatSaturated',selenium:'DietarySelenium',sodium:'DietarySodium',sugar:'DietarySugar',thiamin:'DietaryThiamin',totalCarbohydrate:'DietaryCarbohydrates',totalFat:'DietaryFatTotal',vitaminA:'DietaryVitaminA',vitaminB12:'DietaryVitaminB12',vitaminB6:'DietaryVitaminB6',vitaminC:'DietaryVitaminC',vitaminD:'DietaryVitaminD',vitaminE:'DietaryVitaminE',vitaminK:'DietaryVitaminK',zinc:'DietaryZinc'};
/** Native nutrient fields serialized in grams or kilocalories; omission is distinct from a real zero. */
export const nutritionUnits=Object.freeze(Object.fromEntries(('energy energyFromFat biotin caffeine calcium chloride cholesterol chromium copper dietaryFiber folate folicAcid iodine iron magnesium manganese molybdenum monounsaturatedFat niacin pantothenicAcid phosphorus polyunsaturatedFat potassium protein riboflavin saturatedFat selenium sodium sugar thiamin totalCarbohydrate totalFat transFat unsaturatedFat vitaminA vitaminB12 vitaminB6 vitaminC vitaminD vitaminE vitaminK zinc').split(' ').map(key=>[key,key==='energy'||key==='energyFromFat'?'kcal':'g']))) as Readonly<Record<import('./types.js').NutritionNutrient,'g'|'kcal'>>;
const dietaryCatalog=Object.fromEntries((Object.keys(nutritionUnits) as import('./types.js').NutritionNutrient[]).map(key=>[key==='dietaryFiber'?key:`dietary${key[0].toUpperCase()}${key.slice(1)}`,Object.freeze({unit:nutritionUnits[key],healthkit:dietaryIdentifiers[key]?`HKQuantityTypeIdentifier${dietaryIdentifiers[key]}`:null,healthConnect:null})])) as Record<import('./types.js').DietaryMetric,Readonly<{unit:'g'|'kcal';healthkit:string|null;healthConnect:null}>>;
export const healthMetrics=Object.freeze({...catalog,...dietaryCatalog});
export function supportedHealthMetrics(provider: HealthProvider): HealthMetric[] {
  return (Object.keys(healthMetrics) as HealthMetric[]).filter(key => Boolean(healthMetrics[key][provider === 'healthkit' ? 'healthkit' : 'healthConnect']));
}
export function checkMetric(metric: HealthMetric, provider: HealthProvider): void {
  if (!Object.hasOwn(healthMetrics, metric) || !supportedHealthMetrics(provider).includes(metric)) throw new TypeError(`Unsupported ${provider} metric: ${metric}`);
}
