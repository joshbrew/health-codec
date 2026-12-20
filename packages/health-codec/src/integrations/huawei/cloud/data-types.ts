/** Public native type/field inventory. Scopes listed on a guide are candidates, not an AND grant rule or a model guarantee.
 * Device, region, approval and endpoint-specific restrictions still apply. Metadata is inert. */
export const huaweiDataTypes = {
  "com.huawei.continuous.steps.delta": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/step.read"],
    fields: [
      {
        name: "steps_delta",
        type: "int",
        required: true,
        unit: "Step",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/steps-0000001177343435",
  },
  "com.huawei.continuous.steps.total": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/step.read"],
    fields: [
      {
        name: "steps",
        type: "int",
        required: true,
        unit: "Step",
      },
      {
        name: "duration",
        type: "int",
        required: false,
        unit: "Minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/steps-0000001177343435",
  },
  "com.huawei.continuous.calories.burnt": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/calories.read"],
    fields: [
      {
        name: "calories",
        type: "float",
        required: true,
        unit: "Kcal",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/calories-0000001177343441",
  },
  "com.huawei.continuous.calories.burnt.total": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/calories.read"],
    fields: [
      {
        name: "calories_total",
        type: "float",
        required: true,
        unit: "Kcal",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/calories-0000001177343441",
  },
  "com.huawei.continuous.distance.delta": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/distance.read"],
    fields: [
      {
        name: "distance_delta",
        type: "float",
        required: true,
        unit: "Meter",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/distance-0000001131264000",
  },
  "com.huawei.continuous.distance.total": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/distance.read"],
    fields: [
      {
        name: "distance",
        type: "float",
        required: true,
        unit: "Meter",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/distance-0000001131264000",
  },
  "com.huawei.instantaneous.altitude": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/distance.read"],
    fields: [
      {
        name: "altitude",
        type: "float",
        required: true,
        unit: "Meter",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/altitude-0000001177343443",
  },
  "com.huawei.continuous.altitude.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/distance.read"],
    fields: [
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Meter",
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Meter",
      },
      {
        name: "ascent_total",
        type: "float",
        required: false,
        unit: "Meter",
      },
      {
        name: "descent_total",
        type: "float",
        required: false,
        unit: "Meter",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/altitude-0000001177343443",
  },
  "com.huawei.continuous.exercise_intensity.v2": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/strength.read"],
    fields: [
      {
        name: "exercise_type",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/middle-high-intensity-0000001131264002",
  },
  "com.huawei.continuous.exercise_intensity.v2.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/strength.read"],
    fields: [
      {
        name: "intensity_map",
        type: "Map<Integer, Integer>",
        required: true,
        unit: "The key is exercise_type . Example: com.huawei.continuous.exercise_intensity.v2 . The value indicates the duration corresponding to exercise_type in the statistical period. The unit is minute.",
      },
      {
        name: "totalIntensity",
        type: "int",
        required: true,
        unit: "Minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/middle-high-intensity-0000001131264002",
  },
  "com.huawei.active_hours": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activehours.read"],
    fields: [
      {
        name: "isActive",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/activehours-0000001521403798",
  },
  "com.huawei.active_hours.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activehours.read"],
    fields: [
      {
        name: "activeHours",
        type: "int",
        required: true,
        unit: "Hour",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/activehours-0000001521403798",
  },
  "com.huawei.daily_activity_summary": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/dailyactivitysummary.read",
    ],
    fields: [
      {
        name: "steps",
        type: "int",
        required: true,
        unit: "Step",
      },
      {
        name: "activeCalories",
        type: "int",
        required: true,
        unit: "Kcal",
      },
      {
        name: "exerciseTime",
        type: "int",
        required: true,
        unit: "Minute",
      },
      {
        name: "activeHours",
        type: "int",
        required: true,
        unit: "Hour",
      },
      {
        name: "stepsGoal",
        type: "int",
        required: true,
        unit: "Step",
      },
      {
        name: "activeCaloriesGoal",
        type: "int",
        required: true,
        unit: "Kcal",
      },
      {
        name: "exerciseTimeGoal",
        type: "int",
        required: true,
        unit: "Minute",
      },
      {
        name: "activeHoursGoal",
        type: "int",
        required: true,
        unit: "Hour",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/dailyactivitysummary-0000001572243693",
  },
  "com.huawei.instantaneous.speed": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "speed",
        type: "float",
        required: true,
        unit: "m/s",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/speed-0000001131423774",
  },
  "com.huawei.continuous.speed.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "m/s",
      },
      {
        name: "max",
        type: "float",
        required: false,
        unit: "m/s",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/speed-0000001131423774",
  },
  "com.huawei.instantaneous.steps.rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "step_rate",
        type: "float",
        required: true,
        unit: "Steps/min",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/cadence-0000001177423523",
  },
  "com.huawei.continuous.steps.rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Steps/min",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Steps/min",
      },
      {
        name: "min",
        type: "float",
        required: false,
        unit: "Steps/min",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/cadence-0000001177423523",
  },
  "com.huawei.instantaneous.location.sample": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/location.read"],
    fields: [
      {
        name: "latitude",
        type: "float",
        required: true,
        unit: "Degree",
      },
      {
        name: "longitude",
        type: "float",
        required: true,
        unit: "Degree",
      },
      {
        name: "precision",
        type: "float",
        required: false,
        unit: "Meter",
      },
      {
        name: "coordinate",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/location-0000001177423525",
  },
  "com.huawei.location.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/location.read"],
    fields: [
      {
        name: "startLat",
        type: "float",
        required: true,
        unit: "Degree",
      },
      {
        name: "startLon",
        type: "float",
        required: true,
        unit: "Degree",
      },
      {
        name: "endLat",
        type: "float",
        required: true,
        unit: "Degree",
      },
      {
        name: "endLon",
        type: "float",
        required: true,
        unit: "Degree",
      },
      {
        name: "coordinate",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/location-0000001177423525",
  },
  "com.huawei.continuous.jump": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "jump_height",
        type: "float",
        required: true,
        unit: "Meter",
      },
      {
        name: "passage_duration",
        type: "int",
        required: true,
        unit: "Millisecond",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/jump-0000001131264004",
  },
  "com.huawei.continuous.jump.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "jump_times",
        type: "int",
        required: true,
        unit: "Number",
      },
      {
        name: "avg_jump_height",
        type: "float",
        required: false,
        unit: "Meter",
      },
      {
        name: "max_jump_height",
        type: "float",
        required: false,
        unit: "Meter",
      },
      {
        name: "min_jump_height",
        type: "float",
        required: false,
        unit: "Meter",
      },
      {
        name: "avg_passage_duration",
        type: "int",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "max_passage_duration",
        type: "int",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "min_passage_duration",
        type: "int",
        required: false,
        unit: "Millisecond",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/jump-0000001131264004",
  },
  "com.huawei.instantaneous.skip_speed": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "skip_speed",
        type: "int",
        required: true,
        unit: "Jumps per minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/rope-jumping-speed-0000001135054140",
  },
  "com.huawei.continuous.skip_speed.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "int",
        required: true,
        unit: "Jumps per minute",
      },
      {
        name: "max",
        type: "int",
        required: true,
        unit: "Jumps per minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/rope-jumping-speed-0000001135054140",
  },
  "com.huawei.continuous.run.posture": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "ground_contact_time",
        type: "int",
        required: true,
        unit: "Millisecond",
      },
      {
        name: "ground_impact_acceleration",
        type: "int",
        required: false,
        unit: "g (gravity acceleration)",
      },
      {
        name: "swing_angle",
        type: "int",
        required: false,
        unit: "Degree",
      },
      {
        name: "eversion_excursion",
        type: "int",
        required: false,
        unit: "Degree",
      },
      {
        name: "hang_time",
        type: "int",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "ground_hang_time_rate",
        type: "float",
        required: false,
        unit: "-",
      },
      {
        name: "fore_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact",
      },
      {
        name: "hind_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact",
      },
      {
        name: "whole_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact",
      },
      {
        name: "impact_peak",
        type: "float",
        required: false,
        unit: "BW (multiples of body weight)",
      },
      {
        name: "vertical_oscillation",
        type: "float",
        required: false,
        unit: "Centimeter",
      },
      {
        name: "vertical_ratio",
        type: "float",
        required: false,
        unit: "Percentage",
      },
      {
        name: "gc_time_balance",
        type: "float",
        required: false,
        unit: "Percentage (The returned data is for the left foot. For the right foot, the data is calculated as 100% minus the returned value.)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/running-posture-0000001148000958",
  },
  "com.huawei.continuous.run.posture.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg_ground_contact_time",
        type: "int",
        required: true,
        unit: "Millisecond",
      },
      {
        name: "avg_ground_impact_acceleration",
        type: "int",
        required: false,
        unit: "g (gravity acceleration)",
      },
      {
        name: "avg_swing_angle",
        type: "int",
        required: false,
        unit: "Degree",
      },
      {
        name: "avg_eversion_excursion",
        type: "int",
        required: false,
        unit: "Degree",
      },
      {
        name: "avg_hang_time",
        type: "int",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "avg_ground_hang_time_rate",
        type: "float",
        required: false,
        unit: "-",
      },
      {
        name: "fore_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact",
      },
      {
        name: "hind_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact",
      },
      {
        name: "whole_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact",
      },
      {
        name: "avg_impact_peak",
        type: "float",
        required: false,
        unit: "BW (multiples of body weight)",
      },
      {
        name: "avg_vertical_impact_rate",
        type: "float",
        required: false,
        unit: "BW/S",
      },
      {
        name: "avg_gc_time_balance",
        type: "float",
        required: false,
        unit: "Percentage (The returned data is for the left foot. For the right foot, the data is calculated as 100% minus the returned value.)",
      },
      {
        name: "avg_vertical_oscillation",
        type: "float",
        required: false,
        unit: "Centimeter",
      },
      {
        name: "avg_vertical_ratio",
        type: "float",
        required: false,
        unit: "Percentage",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/running-posture-0000001148000958",
  },
  "com.huawei.instantaneous.pedaling_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "rpm",
        type: "float",
        required: true,
        unit: "Rotations per minute (rpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/pedaling-rate-0000001181176851",
  },
  "com.huawei.continuous.pedaling_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Rotations per minute (rpm)",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Rotations per minute (rpm)",
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Rotations per minute (rpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/pedaling-rate-0000001181176851",
  },
  "com.huawei.instantaneous.wheel_rotation": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "rpm",
        type: "float",
        required: true,
        unit: "Rotations per minute (rpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/wheel-rotation-speed-0000001135057518",
  },
  "com.huawei.instantaneous.stroke_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "spm",
        type: "float",
        required: true,
        unit: "Strokes per minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/paddle-frequency-0000001211419771",
  },
  "com.huawei.continuous.stroke_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Strokes per minute",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Strokes per minute",
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Strokes per minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/paddle-frequency-0000001211419771",
  },
  "com.huawei.instantaneous.power.sample": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "power",
        type: "float",
        required: true,
        unit: "Watt (W)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/power-0000001187089202",
  },
  "com.huawei.continuous.power.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Watt",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Watt",
      },
      {
        name: "min",
        type: "float",
        required: false,
        unit: "Watt",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/power-0000001187089202",
  },
  "com.huawei.analog_power": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "analogPower",
        type: "integer",
        required: true,
        unit: "Watt (W)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/analogpower-0000002496531233",
  },
  "com.huawei.analog_power.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avgAnalogPower",
        type: "integer",
        required: true,
        unit: "Watt (W)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/analogpower-0000002496531233",
  },
  "com.huawei.instantaneous.swimming.stroke_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "spm",
        type: "float",
        required: true,
        unit: "Strokes per minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stroke-rate-0000001187247766",
  },
  "com.huawei.continuous.swimming.stroke_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Strokes per minute",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Strokes per minute",
      },
      {
        name: "min",
        type: "float",
        required: false,
        unit: "Strokes per minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stroke-rate-0000001187247766",
  },
  "com.huawei.instantaneous.swimming.swolf": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "swolf",
        type: "float",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/swolf-0000001187407676",
  },
  "com.huawei.continuous.swimming.swolf.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "min",
        type: "float",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/swolf-0000001187407676",
  },
  "com.huawei.resistance": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "resistanceLevel",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resistance-0000001207560594",
  },
  "com.huawei.resistance.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "resistanceLevelOneLowerLimit",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "resistanceLevelTwoLowerLimit",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "resistanceLevelThreeLowerLimit",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "resistanceLevelFourLowerLimit",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "resistanceLevelFiveLowerLimit",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "resistanceLevelFiveUpperLimit",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "resistanceLevelOneTime",
        type: "int",
        required: true,
        unit: "Minute",
      },
      {
        name: "resistanceLevelTwoTime",
        type: "int",
        required: true,
        unit: "Minute",
      },
      {
        name: "resistanceLevelThreeTime",
        type: "int",
        required: true,
        unit: "Minute",
      },
      {
        name: "resistanceLevelFourTime",
        type: "int",
        required: true,
        unit: "Minute",
      },
      {
        name: "resistanceLevelFiveTime",
        type: "int",
        required: true,
        unit: "Minute",
      },
      {
        name: "maxRes",
        type: "int",
        required: false,
        unit: "-",
      },
      {
        name: "minRes",
        type: "int",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resistance-0000001207560594",
  },
  "com.huawei.instantaneous.exercise_heart_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "bpm",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/exercise-heart-rate-0000001274012996",
  },
  "com.huawei.continuous.exercise_heart_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "min",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/exercise-heart-rate-0000001274012996",
  },
  "com.huawei.recovery_heart_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "bpm",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/exercise-restore-heart-rate-0000002048850790",
  },
  "com.huawei.diving_depth": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "depth",
        type: "float",
        required: true,
        unit: "Meter",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/depth-0000001573107653",
  },
  "com.huawei.diving_depth.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Meter",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Meter",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/depth-0000001573107653",
  },
  "com.huawei.water_temperature": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "temperature",
        type: "float",
        required: true,
        unit: "Celsius (°C)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/temperature-0000001522627260",
  },
  "com.huawei.water_temperature.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Celsius (°C)",
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Celsius (°C)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/temperature-0000001522627260",
  },
  "com.huawei.mark_point": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "sn",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "type",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "longitude",
        type: "float",
        required: true,
        unit: "Degree",
      },
      {
        name: "latitude",
        type: "float",
        required: true,
        unit: "Degree",
      },
      {
        name: "color",
        type: "int",
        required: false,
        unit: "-",
      },
      {
        name: "mode",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/mark-point-0000001589132309",
  },
  "com.huawei.activity.training": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "k",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "typ",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "name",
        type: "String",
        required: true,
        unit: "-",
      },
      {
        name: "id",
        type: "String",
        required: true,
        unit: "-",
      },
      {
        name: "val",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "pct",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "tgt",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "t",
        type: "long",
        required: true,
        unit: "Millisecond",
      },
      {
        name: "times",
        type: "int",
        required: true,
        unit: "Number",
      },
      {
        name: "wt",
        type: "float",
        required: true,
        unit: "kg",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/train-0000002039100420",
  },
  "com.huawei.activity.training.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "finishedGroups",
        type: "int",
        required: true,
        unit: "Number",
      },
      {
        name: "trainingActionCount",
        type: "int",
        required: true,
        unit: "Number",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/train-0000002039100420",
  },
  "com.huawei.stair_climbing": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "stairs",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sample_stair_climbing-0000002384235533",
  },
  "com.huawei.stair_climbing.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "floors",
        type: "int",
        required: false,
        unit: "Number",
      },
      {
        name: "stairs",
        type: "int",
        required: false,
        unit: "Number",
      },
      {
        name: "avgFloorSpeed",
        type: "float",
        required: false,
        unit: "Floors/minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sample_stair_climbing-0000002384235533",
  },
  "com.huawei.slope.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avgSlope",
        type: "int",
        required: false,
        unit: "%",
      },
      {
        name: "maxSlope",
        type: "int",
        required: false,
        unit: "%",
      },
      {
        name: "minSlope",
        type: "int",
        required: false,
        unit: "%",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/slope-0000002479429497",
  },
  "com.huawei.lactate_threshold": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "lthrHr",
        type: "integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "lthrPace",
        type: "integer",
        required: false,
        unit: "Seconds per kilometer",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/lactat-threshold-0000002479353505",
  },
  "com.huawei.instantaneous.height": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/heightweight.read",
    ],
    fields: [
      {
        name: "height",
        type: "float",
        required: true,
        unit: "Meter",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/height-0000001131263998",
  },
  "com.huawei.instantaneous.body_weight": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/heightweight.read",
    ],
    fields: [
      {
        name: "body_weight",
        type: "float",
        required: true,
        unit: "kg",
      },
      {
        name: "bmi",
        type: "float",
        required: false,
        unit: "kg/m 2",
      },
      {
        name: "body_fat",
        type: "float",
        required: false,
        unit: "kg",
      },
      {
        name: "body_fat_rate",
        type: "float",
        required: false,
        unit: "Percentage",
      },
      {
        name: "muscle_mass",
        type: "float",
        required: false,
        unit: "kg",
      },
      {
        name: "basal_metabolism",
        type: "float",
        required: false,
        unit: "Kcal/day",
      },
      {
        name: "moisture",
        type: "float",
        required: false,
        unit: "kg",
      },
      {
        name: "moisture_rate",
        type: "float",
        required: false,
        unit: "Percentage",
      },
      {
        name: "visceral_fat_level",
        type: "float",
        required: false,
        unit: "-",
      },
      {
        name: "bone_salt",
        type: "float",
        required: false,
        unit: "kg",
      },
      {
        name: "protein_rate",
        type: "float",
        required: false,
        unit: "Percentage",
      },
      {
        name: "body_age",
        type: "int",
        required: false,
        unit: "-",
      },
      {
        name: "body_score",
        type: "float",
        required: false,
        unit: "Percentage",
      },
      {
        name: "skeletal_musclel_mass",
        type: "float",
        required: false,
        unit: "kg",
      },
      {
        name: "impedance",
        type: "float",
        required: false,
        unit: "Ohm",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/weight-0000001131423772",
  },
  "com.huawei.continuous.body_weight.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/heightweight.read",
    ],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "kg",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "kg",
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "kg",
      },
      {
        name: "last",
        type: "float",
        required: false,
        unit: "kg",
      },
      {
        name: "avg_body_fat_rate",
        type: "float",
        required: false,
        unit: "Percentage",
      },
      {
        name: "max_body_fat_rate",
        type: "float",
        required: false,
        unit: "Percentage",
      },
      {
        name: "min_body_fat_rate",
        type: "float",
        required: false,
        unit: "Percentage",
      },
      {
        name: "avg_skeletal_musclel_mass",
        type: "float",
        required: false,
        unit: "kg",
      },
      {
        name: "max_skeletal_musclel_mass",
        type: "float",
        required: false,
        unit: "kg",
      },
      {
        name: "min_skeletal_musclel_mass",
        type: "float",
        required: false,
        unit: "kg",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/weight-0000001131423772",
  },
  "com.huawei.continuous.sleep.fragment": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/sleep.read"],
    fields: [
      {
        name: "sleep_state",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-0000001131264006",
  },
  "com.huawei.sleep.on_off_bed_record": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/sleep.read"],
    fields: [
      {
        name: "onOffBedState",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/on-off-bed-state-0000001836962169",
  },
  "com.huawei.instantaneous.heart_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "bpm",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780",
  },
  "com.huawei.continuous.heart_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "last",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "minHeartrateBaseline",
        type: "integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "maxHeartrateBaseline",
        type: "integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780",
  },
  "com.huawei.instantaneous.resting_heart_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "bpm",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780",
  },
  "com.huawei.continuous.resting_heart_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "last",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780",
  },
  "com.huawei.instantaneous.stress": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/stress.read"],
    fields: [
      {
        name: "score",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "grade",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "measure_type",
        type: "int",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stress-0000001177423529",
  },
  "com.huawei.instantaneous.stress.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/stress.read"],
    fields: [
      {
        name: "avg",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "max",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "min",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "last",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "measure_count",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stress-0000001177423529",
  },
  "com.huawei.instantaneous.blood_glucose": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodglucose.read",
    ],
    fields: [
      {
        name: "level",
        type: "float",
        required: true,
        unit: "mmol/L",
      },
      {
        name: "measure_time",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-glucose-0000001177423531",
  },
  "com.huawei.cgm_blood_glucose": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodglucose.read",
    ],
    fields: [
      {
        name: "level",
        type: "float",
        required: true,
        unit: "mmol/L",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-glucose-0000001177423531",
  },
  "com.huawei.cgm_blood_glucose.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodglucose.read",
    ],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "mmol/L",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "mmol/L",
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "mmol/L",
      },
      {
        name: "last",
        type: "float",
        required: true,
        unit: "mmol/L",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-glucose-0000001177423531",
  },
  "com.huawei.instantaneous.blood_pressure": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodpressure.read",
    ],
    fields: [
      {
        name: "systolic_pressure",
        type: "float",
        required: true,
        unit: "mmHg",
      },
      {
        name: "diastolic_pressure",
        type: "float",
        required: true,
        unit: "mmHg",
      },
      {
        name: "sphygmus",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "measurement_anomaly_flag",
        type: "int",
        required: false,
        unit: "-",
      },
      {
        name: "before_measure_activities",
        type: "string",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-pressure-0000001177343449",
  },
  "com.huawei.continuous.body.blood_pressure.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodpressure.read",
    ],
    fields: [
      {
        name: "systolic_pressure_avg",
        type: "float",
        required: true,
        unit: "mmHg",
      },
      {
        name: "systolic_pressure_max",
        type: "float",
        required: true,
        unit: "mmHg",
      },
      {
        name: "systolic_pressure_min",
        type: "float",
        required: true,
        unit: "mmHg",
      },
      {
        name: "systolic_pressure_last",
        type: "float",
        required: false,
        unit: "mmHg",
      },
      {
        name: "diastolic_pressure_avg",
        type: "float",
        required: true,
        unit: "mmHg",
      },
      {
        name: "diastolic_pressure_max",
        type: "float",
        required: true,
        unit: "mmHg",
      },
      {
        name: "diastolic_pressure_min",
        type: "float",
        required: true,
        unit: "mmHg",
      },
      {
        name: "diastolic_pressure_last",
        type: "float",
        required: false,
        unit: "mmHg",
      },
      {
        name: "sphygmus_avg",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "sphygmus_max",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "sphygmus_min",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "sphygmus_last",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-pressure-0000001177343449",
  },
  "com.huawei.instantaneous.spo2": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/oxygensaturation.read",
    ],
    fields: [
      {
        name: "saturation",
        type: "float",
        required: true,
        unit: "Percentage",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-oxygen-0000001131264010",
  },
  "com.huawei.continuous.spo2.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/oxygensaturation.read",
    ],
    fields: [
      {
        name: "saturation_avg",
        type: "float",
        required: true,
        unit: "Percentage",
      },
      {
        name: "saturation_max",
        type: "float",
        required: true,
        unit: "Percentage",
      },
      {
        name: "saturation_min",
        type: "float",
        required: true,
        unit: "Percentage",
      },
      {
        name: "saturation_last",
        type: "float",
        required: false,
        unit: "Percentage",
      },
      {
        name: "minOxygenSaturationBaseline",
        type: "float",
        required: false,
        unit: "Percentage",
      },
      {
        name: "maxOxygenSaturationBaseline",
        type: "float",
        required: false,
        unit: "Percentage",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-oxygen-0000001131264010",
  },
  "com.huawei.instantaneous.body.temperature": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bodytemperature.read",
    ],
    fields: [
      {
        name: "temperature",
        type: "float",
        required: true,
        unit: "Degree Celsius",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533",
  },
  "com.huawei.continuous.body.temperature.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bodytemperature.read",
    ],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Degree Celsius",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Degree Celsius",
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Degree Celsius",
      },
      {
        name: "last",
        type: "float",
        required: false,
        unit: "Degree Celsius",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533",
  },
  "com.huawei.instantaneous.skin.temperature": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bodytemperature.read",
    ],
    fields: [
      {
        name: "temperature",
        type: "float",
        required: true,
        unit: "Degree Celsius",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533",
  },
  "com.huawei.continuous.skin.temperature.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bodytemperature.read",
    ],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Degree Celsius",
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Degree Celsius",
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Degree Celsius",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533",
  },
  "com.huawei.continuous.ecg_detail": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/hearthealth.read"],
    fields: [
      {
        name: "ecg_type",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "voltage_datas",
        type: "String",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/ecg-measurement-details-0000001131423786",
  },
  "com.huawei.continuous.menstrual_flow": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/reproductive.read",
    ],
    fields: [
      {
        name: "volume",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/reproductive-0000001280598445",
  },
  "com.huawei.dysmenorrhoea": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/reproductive.read",
    ],
    fields: [
      {
        name: "level",
        type: "int",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/reproductive-0000001280598445",
  },
  "com.huawei.physical_symptoms": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/reproductive.read",
    ],
    fields: [
      {
        name: "physicalSymptoms",
        type: "String",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/reproductive-0000001280598445",
  },
  "com.huawei.vo2max": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "vo2max",
        type: "int",
        required: true,
        unit: "ml/kg/min",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/vo2max-0000001279093573",
  },
  "com.huawei.vo2max.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "avg",
        type: "int",
        required: true,
        unit: "ml/kg/min",
      },
      {
        name: "max",
        type: "int",
        required: true,
        unit: "ml/kg/min",
      },
      {
        name: "min",
        type: "int",
        required: true,
        unit: "ml/kg/min",
      },
      {
        name: "last",
        type: "int",
        required: true,
        unit: "ml/kg/min",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/vo2max-0000001279093573",
  },
  "com.huawei.sleep_respiratory_detail": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "type",
        type: "int",
        required: true,
        unit: "ENUM",
      },
      {
        name: "value",
        type: "float",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-breathing-0000001399183509",
  },
  "com.huawei.sleep_respiratory_event": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "eventName",
        type: "int",
        required: true,
        unit: "ENUM",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-breathing-0000001399183509",
  },
  "com.huawei.resting_calories": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/calories.read"],
    fields: [
      {
        name: "calories",
        type: "float",
        required: true,
        unit: "Kcal",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resting-calories-0000001714018806",
  },
  "com.huawei.resting_calories.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/calories.read"],
    fields: [
      {
        name: "predictedCalories",
        type: "float",
        required: false,
        unit: "Kcal",
      },
      {
        name: "totalCalories",
        type: "float",
        required: true,
        unit: "Kcal",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resting-calories-0000001714018806",
  },
  "com.huawei.emotion": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/emotion.read"],
    fields: [
      {
        name: "emotionStatus",
        type: "int",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/emotion-0000002049029132",
  },
  "com.huawei.emotion.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/emotion.read"],
    fields: [
      {
        name: "allCount",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "happyCount",
        type: "int",
        required: false,
        unit: "-",
      },
      {
        name: "peaceCount",
        type: "int",
        required: false,
        unit: "-",
      },
      {
        name: "unHappyCount",
        type: "int",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/emotion-0000002049029132",
  },
  "com.huawei.heart_rate_variability": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "heartRateVariabilityRMSSD",
        type: "int",
        required: false,
        unit: "Millisecond",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-heart-rate-variability-0000002258349489",
  },
  "com.huawei.instantaneous.breathe_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "breatheRate",
        type: "int",
        required: true,
        unit: "Times/minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-breathe-rate-0000002223400302",
  },
  "com.huawei.continuous.breathe_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "maxBreatheRate",
        type: "int",
        required: true,
        unit: "Times/minute",
      },
      {
        name: "minBreatheRate",
        type: "int",
        required: true,
        unit: "Times/minute",
      },
      {
        name: "avgBreatheRate",
        type: "int",
        required: true,
        unit: "Times/minute",
      },
      {
        name: "minBreathrateBaseline",
        type: "int",
        required: false,
        unit: "Times/minute",
      },
      {
        name: "maxBreathrateBaseline",
        type: "int",
        required: false,
        unit: "Times/minute",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-breathe-rate-0000002223400302",
  },
  "com.huawei.jumping_rope.statistics": {
    documentedReadScopes: [],
    fields: [
      {
        name: "skipNum",
        type: "int",
        required: true,
        unit: "Number",
      },
      {
        name: "maxSkippingTimes",
        type: "int",
        required: false,
        unit: "Number",
      },
      {
        name: "stumblingRope",
        type: "int",
        required: false,
        unit: "Number",
      },
      {
        name: "restTime",
        type: "int",
        required: false,
        unit: "Second",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/rope-jumping-0000001178078191",
  },
  "com.huawei.swimming.statistics": {
    documentedReadScopes: [],
    fields: [
      {
        name: "pullTimes",
        type: "int",
        required: true,
        unit: "Times",
      },
      {
        name: "strokeType",
        type: "int",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/swimming-0000001184462440",
  },
  "com.huawei.snowboarding.statistics": {
    documentedReadScopes: [],
    fields: [
      {
        name: "startGpsPointIndex",
        type: "int",
        required: false,
        unit: "Point",
      },
      {
        name: "endGpsPointIndex",
        type: "int",
        required: false,
        unit: "Point",
      },
      {
        name: "cableStartGpsPointIndex",
        type: "int",
        required: false,
        unit: "Point",
      },
      {
        name: "cableEndGpsPointIndex",
        type: "int",
        required: false,
        unit: "Point",
      },
      {
        name: "slopeDegree",
        type: "float",
        required: false,
        unit: "Degree",
      },
      {
        name: "slopePercent",
        type: "float",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/skiing-0000001184780916",
  },
  "com.huawei.golf_area.statistics": {
    documentedReadScopes: [],
    fields: [
      {
        name: "hole",
        type: "int",
        required: true,
        unit: "N/A",
      },
      {
        name: "par",
        type: "int",
        required: true,
        unit: "Stroke",
      },
      {
        name: "swingCount",
        type: "int",
        required: true,
        unit: "Stroke",
      },
      {
        name: "handicap",
        type: "int",
        required: false,
        unit: "Stroke",
      },
      {
        name: "putter",
        type: "int",
        required: false,
        unit: "Stroke",
      },
      {
        name: "penalty",
        type: "int",
        required: false,
        unit: "Stroke",
      },
      {
        name: "fairwayHit",
        type: "int",
        required: false,
        unit: "N/A",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/golf-0000001229820575",
  },
  "com.huawei.continuous.ecg_record": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/hearthealth.read"],
    fields: [
      {
        name: "ecg_type",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "avg_heart_rate",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "ecg_arrhythmia_type",
        type: "long",
        required: false,
        unit: "-",
      },
      {
        name: "user_symptom",
        type: "long",
        required: false,
        unit: "-",
      },
      {
        name: "sampling_frequency",
        type: "int",
        required: false,
        unit: "Hz",
      },
      {
        name: "ecg_algorithm_version",
        type: "String",
        required: false,
        unit: "-",
      },
      {
        name: "ecg_data_sources",
        type: "String",
        required: false,
        unit: "-",
      },
      {
        name: "ecg_data_length",
        type: "int",
        required: false,
        unit: "-",
      },
      {
        name: "package_name",
        type: "String",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/ecg-measurement-record-0000001131831084",
  },
  "com.huawei.health.record.sleep": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/sleep.read"],
    fields: [
      {
        name: "fall_asleep_time",
        type: "long",
        required: true,
        unit: "Millisecond",
      },
      {
        name: "wakeup_time",
        type: "long",
        required: true,
        unit: "Millisecond",
      },
      {
        name: "all_sleep_time",
        type: "int",
        required: true,
        unit: "Minute",
      },
      {
        name: "light_sleep_time",
        type: "int",
        required: false,
        unit: "Minute",
      },
      {
        name: "deep_sleep_time",
        type: "int",
        required: false,
        unit: "Minute",
      },
      {
        name: "dream_time",
        type: "int",
        required: false,
        unit: "Minute",
      },
      {
        name: "awake_time",
        type: "int",
        required: false,
        unit: "Minute",
      },
      {
        name: "wakeup_count",
        type: "int",
        required: false,
        unit: "Number",
      },
      {
        name: "deep_sleep_part",
        type: "int",
        required: false,
        unit: "Score",
      },
      {
        name: "sleep_score",
        type: "int",
        required: false,
        unit: "Score",
      },
      {
        name: "go_bed_time",
        type: "long",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "prepare_sleep_time",
        type: "long",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "off_bed_time",
        type: "long",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "sleep_type",
        type: "int",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-record-0000001177830493",
  },
  "com.huawei.health.record.tachycardia": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/hearthealth.read"],
    fields: [
      {
        name: "threshold",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "avg_heart_rate",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "max_heart_rate",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "min_heart_rate",
        type: "float",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/tachycardia-bradycardia-0000001131990854",
  },
  "com.huawei.health.record.bradycardia": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/hearthealth.read"],
    fields: [
      {
        name: "threshold",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "avg_heart_rate",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "max_heart_rate",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "min_heart_rate",
        type: "float",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/tachycardia-bradycardia-0000001131990854",
  },
  "com.huawei.health.record.menstrual_cycle": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/reproductive.read",
    ],
    fields: [
      {
        name: "recordDay",
        type: "int",
        required: true,
        unit: "Day",
      },
      {
        name: "status",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "subStatus",
        type: "int",
        required: true,
        unit: "-",
      },
      {
        name: "timeZone",
        type: "string",
        required: true,
        unit: "-",
      },
      {
        name: "remarks",
        type: "string",
        required: false,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/menstrual-cycle-0000001207140290",
  },
  "com.huawei.health.record.ventilator": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "sysMode",
        type: "int",
        required: true,
        unit: "ENUM",
      },
      {
        name: "sysSessionDate",
        type: "long",
        required: true,
        unit: "ms",
      },
      {
        name: "eventAhi",
        type: "float",
        required: true,
        unit: "Times per hour",
      },
      {
        name: "sysDuration",
        type: "int",
        required: false,
        unit: "Minutes",
      },
      {
        name: "lumisTidvolMedian",
        type: "float",
        required: false,
        unit: "ml",
      },
      {
        name: "lumisTidvol95",
        type: "float",
        required: false,
        unit: "ml",
      },
      {
        name: "lumisTidvolMax",
        type: "float",
        required: false,
        unit: "ml",
      },
      {
        name: "clinicalRespRateMedian",
        type: "float",
        required: false,
        unit: "Breath",
      },
      {
        name: "clinicalRespRate95",
        type: "float",
        required: false,
        unit: "Breath",
      },
      {
        name: "clinicalRespRateMax",
        type: "float",
        required: false,
        unit: "Breath",
      },
      {
        name: "lumisIeratioMedian",
        type: "float",
        required: false,
        unit: "-",
      },
      {
        name: "lumisIeratioQuantile95",
        type: "float",
        required: false,
        unit: "-",
      },
      {
        name: "lumisIeratioMax",
        type: "float",
        required: false,
        unit: "-",
      },
      {
        name: "maskOff",
        type: "int",
        required: false,
        unit: "Breath",
      },
      {
        name: "hypoventilationIndex",
        type: "float",
        required: false,
        unit: "Times per hour",
      },
      {
        name: "obstructiveApneaIndex",
        type: "float",
        required: false,
        unit: "Times per hour",
      },
      {
        name: "pressureBelow95",
        type: "float",
        required: false,
        unit: "cmH2O",
      },
      {
        name: "hypoventilationEventTimes",
        type: "int",
        required: false,
        unit: "Breath",
      },
      {
        name: "snoringEventTimes",
        type: "int",
        required: false,
        unit: "Breath",
      },
      {
        name: "obstructiveApneaEventTimes",
        type: "int",
        required: false,
        unit: "Breath",
      },
      {
        name: "centerApneaEventTimes",
        type: "int",
        required: false,
        unit: "Breath",
      },
      {
        name: "airflowLimitEventTimes",
        type: "int",
        required: false,
        unit: "Breath",
      },
      {
        name: "massiveLeakEventTimes",
        type: "int",
        required: false,
        unit: "Breath",
      },
      {
        name: "unknowEventTimes",
        type: "int",
        required: false,
        unit: "Breath",
      },
      {
        name: "allEventTimes",
        type: "int",
        required: false,
        unit: "Breath",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-breathing-record-0000001399223505",
  },
  "com.huawei.health.record.lowSpo2Alert": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/oxygensaturation.read",
    ],
    fields: [
      {
        name: "threshold",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "maxSpO2",
        type: "float",
        required: true,
        unit: "-",
      },
      {
        name: "minSpO2",
        type: "float",
        required: true,
        unit: "-",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/bradycardia-0000001769443353",
  },
  "com.huawei.health.record.dynamic_bp": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodpressure.read",
    ],
    fields: [
      {
        name: "planID",
        type: "string",
        required: false,
        unit: "N/A",
      },
      {
        name: "planStartTime",
        type: "Long",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "planEndTime",
        type: "Long",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "planActualTime",
        type: "Long",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "planStatus",
        type: "Integer",
        required: false,
        unit: "N/A",
      },
      {
        name: "gasBagType",
        type: "Integer",
        required: false,
        unit: "N/A",
      },
      {
        name: "sleepStartTime",
        type: "Long",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "sleepEndTime",
        type: "Long",
        required: false,
        unit: "Millisecond",
      },
      {
        name: "validCntAll",
        type: "Integer",
        required: false,
        unit: "Number",
      },
      {
        name: "cntAll",
        type: "Integer",
        required: false,
        unit: "Number",
      },
      {
        name: "maxSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "maxDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "maxHeartRateAll",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "midSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "midDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "midHeartRateAll",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "minSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "minDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "minHeartRateAll",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "avgSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "avgDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "avgHeartRateAll",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "stdSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "stdDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "stdHeartRateAll",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "coefSystolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "coefDiastolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "coefHeartRateAll",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "loadSystolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "loadDiastolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "dropSystolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "dropDiastolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "peakSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "peakDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "validCntWake",
        type: "Integer",
        required: false,
        unit: "Number",
      },
      {
        name: "cntWake",
        type: "Integer",
        required: false,
        unit: "Number",
      },
      {
        name: "maxSystolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "maxDiastolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "maxHeartRateWake",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "midSystolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "midDiastolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "midHeartRateWake",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "minSystolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "minDiastolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "minHeartRateWake",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "avgSystolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "avgDiastolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "avgHeartRateWake",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "stdSystolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "stdDiastolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "stdHeartRateWake",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "coefSystolicBpWake",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "coefDiastolicBpWake",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "coefHeartRateWake",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "loadSystolicBpWake",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "loadDiastolicBpWake",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "validCntSleep",
        type: "Integer",
        required: false,
        unit: "Number",
      },
      {
        name: "cntSleep",
        type: "Integer",
        required: false,
        unit: "Number",
      },
      {
        name: "maxSystolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "maxDiastolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "maxHeartRateSleep",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "midSystolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "midDiastolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "midHeartRateSleep",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "minSystolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "minDiastolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "minHeartRateSleep",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "avgSystolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "avgDiastolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "avgHeartRateSleep",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "stdSystolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "stdDiastolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "stdHeartRateSleep",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "coefSystolicBpSleep",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "coefDiastolicBpSleep",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "coefHeartRateSleep",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "loadSystolicBpSleep",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "loadDiastolicBpSleep",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "validCntWakeTwo",
        type: "Integer",
        required: false,
        unit: "Number",
      },
      {
        name: "cntWakeTwo",
        type: "Integer",
        required: false,
        unit: "Number",
      },
      {
        name: "maxSystolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "maxDiastolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "maxHeartRateWakeTwo",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "midSystolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "midDiastolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "midHeartRateWakeTwo",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "minSystolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "minDiastolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "minHeartRateWakeTwo",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "avgSystolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "avgDiastolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "avgHeartRateWakeTwo",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "stdSystolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "stdDiastolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg",
      },
      {
        name: "stdHeartRateWakeTwo",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)",
      },
      {
        name: "coefSystolicBpWakeTwo",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "coefDiastolicBpWakeTwo",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "coefHeartRateWakeTwo",
        type: "Double",
        required: false,
        unit: "N/A",
      },
      {
        name: "extendData",
        type: "String",
        required: false,
        unit: "N/A",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-ambulatory-blood-pressure-report-0000001993911536",
  },
  "com.huawei.health.record.hyperthermia": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bodytemperature.read",
    ],
    fields: [
      {
        name: "highBodyTemperatureAlarm",
        type: "float",
        required: true,
        unit: "N/A",
      },
    ],
    source:
      "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/hyperthermia-0000002047577688",
  },
} as const;
export type HuaweiDataType = keyof typeof huaweiDataTypes;
/** Known native value names for a selected data type; no value slot or unit conversion is invented. */
export type HuaweiFieldName<Type extends HuaweiDataType> =
  (typeof huaweiDataTypes)[Type]["fields"][number]["name"];
