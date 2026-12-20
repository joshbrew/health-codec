// Protocol facts from Google Health data-type guide, reviewed 2026-10-21. See evidence/coverage/google-health-coverage.json.
export const googleHealthDataTypes = {
  "active-energy-burned": {
    "field": "activeEnergyBurned",
    "filter": "active_energy_burned",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": false
  },
  "active-minutes": {
    "field": "activeMinutes",
    "filter": "active_minutes",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "active-zone-minutes": {
    "field": "activeZoneMinutes",
    "filter": "active_zone_minutes",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "activity-level": {
    "field": "activityLevel",
    "filter": "activity_level",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "altitude": {
    "field": "altitude",
    "filter": "altitude",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "blood-glucose": {
    "field": "bloodGlucose",
    "filter": "blood_glucose",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "body-fat": {
    "field": "bodyFat",
    "filter": "body_fat",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "calories-in-heart-rate-zone": {
    "field": "caloriesInHeartRateZone",
    "filter": "calories_in_heart_rate_zone",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "core-body-temperature": {
    "field": "coreBodyTemperature",
    "filter": "core_body_temperature",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": false
  },
  "daily-heart-rate-variability": {
    "field": "dailyHeartRateVariability",
    "filter": "daily_heart_rate_variability",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-heart-rate-zones": {
    "field": "dailyHeartRateZones",
    "filter": "daily_heart_rate_zones",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-oxygen-saturation": {
    "field": "dailyOxygenSaturation",
    "filter": "daily_oxygen_saturation",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-respiratory-rate": {
    "field": "dailyRespiratoryRate",
    "filter": "daily_respiratory_rate",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-resting-heart-rate": {
    "field": "dailyRestingHeartRate",
    "filter": "daily_resting_heart_rate",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-sleep-temperature-derivations": {
    "field": "dailySleepTemperatureDerivations",
    "filter": "daily_sleep_temperature_derivations",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "daily-vo2-max": {
    "field": "dailyVo2Max",
    "filter": "daily_vo2_max",
    "kind": "Daily",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": false
  },
  "distance": {
    "field": "distance",
    "filter": "distance",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "electrocardiogram": {
    "field": "electrocardiogram",
    "filter": "electrocardiogram",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.ecg.readonly",
    "operations": [
      "list"
    ],
    "webhook": false
  },
  "exercise": {
    "field": "exercise",
    "filter": "exercise",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "get",
      "reconcile"
    ],
    "webhook": true
  },
  "floors": {
    "field": "floors",
    "filter": "floors",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "food": {
    "field": "food",
    "filter": "food",
    "kind": "Food",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.nutrition.readonly",
    "operations": [
      "list",
      "get"
    ],
    "webhook": false
  },
  "food-measurement-unit": {
    "field": "foodMeasurementUnit",
    "filter": "food_measurement_unit",
    "kind": "Food",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.nutrition.readonly",
    "operations": [
      "list",
      "get"
    ],
    "webhook": false
  },
  "heart-rate": {
    "field": "heartRate",
    "filter": "heart_rate",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "heart-rate-variability": {
    "field": "heartRateVariability",
    "filter": "heart_rate_variability",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "height": {
    "field": "height",
    "filter": "height",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "get",
      "reconcile"
    ],
    "webhook": true
  },
  "hydration-log": {
    "field": "hydrationLog",
    "filter": "hydration_log",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.nutrition.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "irregular-rhythm-notification": {
    "field": "irregularRhythmNotification",
    "filter": "irregular_rhythm_notification",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.irn.readonly",
    "operations": [
      "list"
    ],
    "webhook": false
  },
  "menstrual-period": {
    "field": "menstrualPeriod",
    "filter": "menstrual_period",
    "kind": "Interval",
    "version": "v4",
    "scope": null,
    "operations": [],
    "webhook": false
  },
  "moods": {
    "field": "moods",
    "filter": "moods",
    "kind": "Sample",
    "version": "v4",
    "scope": null,
    "operations": [],
    "webhook": false
  },
  "nutrition-log": {
    "field": "nutritionLog",
    "filter": "nutrition_log",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.nutrition.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "ovulation-test": {
    "field": "ovulationTest",
    "filter": "ovulation_test",
    "kind": "Sample",
    "version": "v4",
    "scope": null,
    "operations": [],
    "webhook": false
  },
  "oxygen-saturation": {
    "field": "oxygenSaturation",
    "filter": "oxygen_saturation",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": false
  },
  "respiratory-rate-sleep-summary": {
    "field": "respiratoryRateSleepSummary",
    "filter": "respiratory_rate_sleep_summary",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": true
  },
  "run-vo2-max": {
    "field": "runVo2Max",
    "filter": "run_vo2_max",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "sedentary-period": {
    "field": "sedentaryPeriod",
    "filter": "sedentary_period",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "skin-temperature-sensors": {
    "field": "skinTemperatureSensors",
    "filter": "skin_temperature_sensors",
    "kind": "Sample",
    "version": "v4beta",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list"
    ],
    "webhook": false
  },
  "sleep": {
    "field": "sleep",
    "filter": "sleep",
    "kind": "Session",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.sleep.readonly",
    "operations": [
      "list",
      "get",
      "reconcile"
    ],
    "webhook": true
  },
  "steps": {
    "field": "steps",
    "filter": "steps",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "swim-lengths-data": {
    "field": "swimLengthsData",
    "filter": "swim_lengths_data",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": false
  },
  "symptoms": {
    "field": "symptoms",
    "filter": "symptoms",
    "kind": "Sample",
    "version": "v4",
    "scope": null,
    "operations": [],
    "webhook": false
  },
  "time-in-heart-rate-zone": {
    "field": "timeInHeartRateZone",
    "filter": "time_in_heart_rate_zone",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  },
  "total-calories": {
    "field": "totalCalories",
    "filter": "total_calories",
    "kind": "Interval",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "rollup",
      "dailyRollup"
    ],
    "webhook": false
  },
  "vo2-max": {
    "field": "vo2Max",
    "filter": "vo2_max",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.activity_and_fitness.readonly",
    "operations": [
      "list",
      "reconcile"
    ],
    "webhook": false
  },
  "weight": {
    "field": "weight",
    "filter": "weight",
    "kind": "Sample",
    "version": "v4",
    "scope": "https://www.googleapis.com/auth/googlehealth.health_metrics_and_measurements.readonly",
    "operations": [
      "list",
      "get",
      "reconcile",
      "rollup",
      "dailyRollup"
    ],
    "webhook": true
  }
} as const;
export type GoogleHealthDataType = keyof typeof googleHealthDataTypes;

for(const info of Object.values(googleHealthDataTypes)){Object.freeze(info.operations);Object.freeze(info);}
Object.freeze(googleHealthDataTypes);
