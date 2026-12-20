// src/integrations/huawei/cloud/client.ts
import { CloudError } from "./helpers.js";
import { json } from "./helpers.js";

// src/integrations/huawei/cloud/data-types.ts
var huaweiDataTypes = {
  "com.huawei.continuous.steps.delta": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/step.read"],
    fields: [
      {
        name: "steps_delta",
        type: "int",
        required: true,
        unit: "Step"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/steps-0000001177343435"
  },
  "com.huawei.continuous.steps.total": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/step.read"],
    fields: [
      {
        name: "steps",
        type: "int",
        required: true,
        unit: "Step"
      },
      {
        name: "duration",
        type: "int",
        required: false,
        unit: "Minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/steps-0000001177343435"
  },
  "com.huawei.continuous.calories.burnt": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/calories.read"],
    fields: [
      {
        name: "calories",
        type: "float",
        required: true,
        unit: "Kcal"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/calories-0000001177343441"
  },
  "com.huawei.continuous.calories.burnt.total": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/calories.read"],
    fields: [
      {
        name: "calories_total",
        type: "float",
        required: true,
        unit: "Kcal"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/calories-0000001177343441"
  },
  "com.huawei.continuous.distance.delta": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/distance.read"],
    fields: [
      {
        name: "distance_delta",
        type: "float",
        required: true,
        unit: "Meter"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/distance-0000001131264000"
  },
  "com.huawei.continuous.distance.total": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/distance.read"],
    fields: [
      {
        name: "distance",
        type: "float",
        required: true,
        unit: "Meter"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/distance-0000001131264000"
  },
  "com.huawei.instantaneous.altitude": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/distance.read"],
    fields: [
      {
        name: "altitude",
        type: "float",
        required: true,
        unit: "Meter"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/altitude-0000001177343443"
  },
  "com.huawei.continuous.altitude.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/distance.read"],
    fields: [
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Meter"
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Meter"
      },
      {
        name: "ascent_total",
        type: "float",
        required: false,
        unit: "Meter"
      },
      {
        name: "descent_total",
        type: "float",
        required: false,
        unit: "Meter"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/altitude-0000001177343443"
  },
  "com.huawei.continuous.exercise_intensity.v2": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/strength.read"],
    fields: [
      {
        name: "exercise_type",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/middle-high-intensity-0000001131264002"
  },
  "com.huawei.continuous.exercise_intensity.v2.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/strength.read"],
    fields: [
      {
        name: "intensity_map",
        type: "Map<Integer, Integer>",
        required: true,
        unit: "The key is exercise_type . Example: com.huawei.continuous.exercise_intensity.v2 . The value indicates the duration corresponding to exercise_type in the statistical period. The unit is minute."
      },
      {
        name: "totalIntensity",
        type: "int",
        required: true,
        unit: "Minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/middle-high-intensity-0000001131264002"
  },
  "com.huawei.active_hours": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activehours.read"],
    fields: [
      {
        name: "isActive",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/activehours-0000001521403798"
  },
  "com.huawei.active_hours.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activehours.read"],
    fields: [
      {
        name: "activeHours",
        type: "int",
        required: true,
        unit: "Hour"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/activehours-0000001521403798"
  },
  "com.huawei.daily_activity_summary": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/dailyactivitysummary.read"
    ],
    fields: [
      {
        name: "steps",
        type: "int",
        required: true,
        unit: "Step"
      },
      {
        name: "activeCalories",
        type: "int",
        required: true,
        unit: "Kcal"
      },
      {
        name: "exerciseTime",
        type: "int",
        required: true,
        unit: "Minute"
      },
      {
        name: "activeHours",
        type: "int",
        required: true,
        unit: "Hour"
      },
      {
        name: "stepsGoal",
        type: "int",
        required: true,
        unit: "Step"
      },
      {
        name: "activeCaloriesGoal",
        type: "int",
        required: true,
        unit: "Kcal"
      },
      {
        name: "exerciseTimeGoal",
        type: "int",
        required: true,
        unit: "Minute"
      },
      {
        name: "activeHoursGoal",
        type: "int",
        required: true,
        unit: "Hour"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/dailyactivitysummary-0000001572243693"
  },
  "com.huawei.instantaneous.speed": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "speed",
        type: "float",
        required: true,
        unit: "m/s"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/speed-0000001131423774"
  },
  "com.huawei.continuous.speed.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "m/s"
      },
      {
        name: "max",
        type: "float",
        required: false,
        unit: "m/s"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/speed-0000001131423774"
  },
  "com.huawei.instantaneous.steps.rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "step_rate",
        type: "float",
        required: true,
        unit: "Steps/min"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/cadence-0000001177423523"
  },
  "com.huawei.continuous.steps.rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Steps/min"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Steps/min"
      },
      {
        name: "min",
        type: "float",
        required: false,
        unit: "Steps/min"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/cadence-0000001177423523"
  },
  "com.huawei.instantaneous.location.sample": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/location.read"],
    fields: [
      {
        name: "latitude",
        type: "float",
        required: true,
        unit: "Degree"
      },
      {
        name: "longitude",
        type: "float",
        required: true,
        unit: "Degree"
      },
      {
        name: "precision",
        type: "float",
        required: false,
        unit: "Meter"
      },
      {
        name: "coordinate",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/location-0000001177423525"
  },
  "com.huawei.location.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/location.read"],
    fields: [
      {
        name: "startLat",
        type: "float",
        required: true,
        unit: "Degree"
      },
      {
        name: "startLon",
        type: "float",
        required: true,
        unit: "Degree"
      },
      {
        name: "endLat",
        type: "float",
        required: true,
        unit: "Degree"
      },
      {
        name: "endLon",
        type: "float",
        required: true,
        unit: "Degree"
      },
      {
        name: "coordinate",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/location-0000001177423525"
  },
  "com.huawei.continuous.jump": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "jump_height",
        type: "float",
        required: true,
        unit: "Meter"
      },
      {
        name: "passage_duration",
        type: "int",
        required: true,
        unit: "Millisecond"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/jump-0000001131264004"
  },
  "com.huawei.continuous.jump.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "jump_times",
        type: "int",
        required: true,
        unit: "Number"
      },
      {
        name: "avg_jump_height",
        type: "float",
        required: false,
        unit: "Meter"
      },
      {
        name: "max_jump_height",
        type: "float",
        required: false,
        unit: "Meter"
      },
      {
        name: "min_jump_height",
        type: "float",
        required: false,
        unit: "Meter"
      },
      {
        name: "avg_passage_duration",
        type: "int",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "max_passage_duration",
        type: "int",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "min_passage_duration",
        type: "int",
        required: false,
        unit: "Millisecond"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/jump-0000001131264004"
  },
  "com.huawei.instantaneous.skip_speed": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "skip_speed",
        type: "int",
        required: true,
        unit: "Jumps per minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/rope-jumping-speed-0000001135054140"
  },
  "com.huawei.continuous.skip_speed.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "int",
        required: true,
        unit: "Jumps per minute"
      },
      {
        name: "max",
        type: "int",
        required: true,
        unit: "Jumps per minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/rope-jumping-speed-0000001135054140"
  },
  "com.huawei.continuous.run.posture": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "ground_contact_time",
        type: "int",
        required: true,
        unit: "Millisecond"
      },
      {
        name: "ground_impact_acceleration",
        type: "int",
        required: false,
        unit: "g (gravity acceleration)"
      },
      {
        name: "swing_angle",
        type: "int",
        required: false,
        unit: "Degree"
      },
      {
        name: "eversion_excursion",
        type: "int",
        required: false,
        unit: "Degree"
      },
      {
        name: "hang_time",
        type: "int",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "ground_hang_time_rate",
        type: "float",
        required: false,
        unit: "-"
      },
      {
        name: "fore_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact"
      },
      {
        name: "hind_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact"
      },
      {
        name: "whole_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact"
      },
      {
        name: "impact_peak",
        type: "float",
        required: false,
        unit: "BW (multiples of body weight)"
      },
      {
        name: "vertical_oscillation",
        type: "float",
        required: false,
        unit: "Centimeter"
      },
      {
        name: "vertical_ratio",
        type: "float",
        required: false,
        unit: "Percentage"
      },
      {
        name: "gc_time_balance",
        type: "float",
        required: false,
        unit: "Percentage (The returned data is for the left foot. For the right foot, the data is calculated as 100% minus the returned value.)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/running-posture-0000001148000958"
  },
  "com.huawei.continuous.run.posture.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg_ground_contact_time",
        type: "int",
        required: true,
        unit: "Millisecond"
      },
      {
        name: "avg_ground_impact_acceleration",
        type: "int",
        required: false,
        unit: "g (gravity acceleration)"
      },
      {
        name: "avg_swing_angle",
        type: "int",
        required: false,
        unit: "Degree"
      },
      {
        name: "avg_eversion_excursion",
        type: "int",
        required: false,
        unit: "Degree"
      },
      {
        name: "avg_hang_time",
        type: "int",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "avg_ground_hang_time_rate",
        type: "float",
        required: false,
        unit: "-"
      },
      {
        name: "fore_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact"
      },
      {
        name: "hind_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact"
      },
      {
        name: "whole_foot_strike_pattern",
        type: "int",
        required: false,
        unit: "Contact"
      },
      {
        name: "avg_impact_peak",
        type: "float",
        required: false,
        unit: "BW (multiples of body weight)"
      },
      {
        name: "avg_vertical_impact_rate",
        type: "float",
        required: false,
        unit: "BW/S"
      },
      {
        name: "avg_gc_time_balance",
        type: "float",
        required: false,
        unit: "Percentage (The returned data is for the left foot. For the right foot, the data is calculated as 100% minus the returned value.)"
      },
      {
        name: "avg_vertical_oscillation",
        type: "float",
        required: false,
        unit: "Centimeter"
      },
      {
        name: "avg_vertical_ratio",
        type: "float",
        required: false,
        unit: "Percentage"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/running-posture-0000001148000958"
  },
  "com.huawei.instantaneous.pedaling_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "rpm",
        type: "float",
        required: true,
        unit: "Rotations per minute (rpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/pedaling-rate-0000001181176851"
  },
  "com.huawei.continuous.pedaling_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Rotations per minute (rpm)"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Rotations per minute (rpm)"
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Rotations per minute (rpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/pedaling-rate-0000001181176851"
  },
  "com.huawei.instantaneous.wheel_rotation": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "rpm",
        type: "float",
        required: true,
        unit: "Rotations per minute (rpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/wheel-rotation-speed-0000001135057518"
  },
  "com.huawei.instantaneous.stroke_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "spm",
        type: "float",
        required: true,
        unit: "Strokes per minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/paddle-frequency-0000001211419771"
  },
  "com.huawei.continuous.stroke_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Strokes per minute"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Strokes per minute"
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Strokes per minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/paddle-frequency-0000001211419771"
  },
  "com.huawei.instantaneous.power.sample": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "power",
        type: "float",
        required: true,
        unit: "Watt (W)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/power-0000001187089202"
  },
  "com.huawei.continuous.power.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Watt"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Watt"
      },
      {
        name: "min",
        type: "float",
        required: false,
        unit: "Watt"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/power-0000001187089202"
  },
  "com.huawei.analog_power": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "analogPower",
        type: "integer",
        required: true,
        unit: "Watt (W)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/analogpower-0000002496531233"
  },
  "com.huawei.analog_power.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avgAnalogPower",
        type: "integer",
        required: true,
        unit: "Watt (W)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/analogpower-0000002496531233"
  },
  "com.huawei.instantaneous.swimming.stroke_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "spm",
        type: "float",
        required: true,
        unit: "Strokes per minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stroke-rate-0000001187247766"
  },
  "com.huawei.continuous.swimming.stroke_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Strokes per minute"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Strokes per minute"
      },
      {
        name: "min",
        type: "float",
        required: false,
        unit: "Strokes per minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stroke-rate-0000001187247766"
  },
  "com.huawei.instantaneous.swimming.swolf": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "swolf",
        type: "float",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/swolf-0000001187407676"
  },
  "com.huawei.continuous.swimming.swolf.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "min",
        type: "float",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/swolf-0000001187407676"
  },
  "com.huawei.resistance": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "resistanceLevel",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resistance-0000001207560594"
  },
  "com.huawei.resistance.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "resistanceLevelOneLowerLimit",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "resistanceLevelTwoLowerLimit",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "resistanceLevelThreeLowerLimit",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "resistanceLevelFourLowerLimit",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "resistanceLevelFiveLowerLimit",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "resistanceLevelFiveUpperLimit",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "resistanceLevelOneTime",
        type: "int",
        required: true,
        unit: "Minute"
      },
      {
        name: "resistanceLevelTwoTime",
        type: "int",
        required: true,
        unit: "Minute"
      },
      {
        name: "resistanceLevelThreeTime",
        type: "int",
        required: true,
        unit: "Minute"
      },
      {
        name: "resistanceLevelFourTime",
        type: "int",
        required: true,
        unit: "Minute"
      },
      {
        name: "resistanceLevelFiveTime",
        type: "int",
        required: true,
        unit: "Minute"
      },
      {
        name: "maxRes",
        type: "int",
        required: false,
        unit: "-"
      },
      {
        name: "minRes",
        type: "int",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resistance-0000001207560594"
  },
  "com.huawei.instantaneous.exercise_heart_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "bpm",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/exercise-heart-rate-0000001274012996"
  },
  "com.huawei.continuous.exercise_heart_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "min",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/exercise-heart-rate-0000001274012996"
  },
  "com.huawei.recovery_heart_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "bpm",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/exercise-restore-heart-rate-0000002048850790"
  },
  "com.huawei.diving_depth": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "depth",
        type: "float",
        required: true,
        unit: "Meter"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/depth-0000001573107653"
  },
  "com.huawei.diving_depth.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Meter"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Meter"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/depth-0000001573107653"
  },
  "com.huawei.water_temperature": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "temperature",
        type: "float",
        required: true,
        unit: "Celsius (\xB0C)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/temperature-0000001522627260"
  },
  "com.huawei.water_temperature.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Celsius (\xB0C)"
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Celsius (\xB0C)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/temperature-0000001522627260"
  },
  "com.huawei.mark_point": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "sn",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "type",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "longitude",
        type: "float",
        required: true,
        unit: "Degree"
      },
      {
        name: "latitude",
        type: "float",
        required: true,
        unit: "Degree"
      },
      {
        name: "color",
        type: "int",
        required: false,
        unit: "-"
      },
      {
        name: "mode",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/mark-point-0000001589132309"
  },
  "com.huawei.activity.training": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "k",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "typ",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "name",
        type: "String",
        required: true,
        unit: "-"
      },
      {
        name: "id",
        type: "String",
        required: true,
        unit: "-"
      },
      {
        name: "val",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "pct",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "tgt",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "t",
        type: "long",
        required: true,
        unit: "Millisecond"
      },
      {
        name: "times",
        type: "int",
        required: true,
        unit: "Number"
      },
      {
        name: "wt",
        type: "float",
        required: true,
        unit: "kg"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/train-0000002039100420"
  },
  "com.huawei.activity.training.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "finishedGroups",
        type: "int",
        required: true,
        unit: "Number"
      },
      {
        name: "trainingActionCount",
        type: "int",
        required: true,
        unit: "Number"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/train-0000002039100420"
  },
  "com.huawei.stair_climbing": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "stairs",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sample_stair_climbing-0000002384235533"
  },
  "com.huawei.stair_climbing.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "floors",
        type: "int",
        required: false,
        unit: "Number"
      },
      {
        name: "stairs",
        type: "int",
        required: false,
        unit: "Number"
      },
      {
        name: "avgFloorSpeed",
        type: "float",
        required: false,
        unit: "Floors/minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sample_stair_climbing-0000002384235533"
  },
  "com.huawei.slope.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "avgSlope",
        type: "int",
        required: false,
        unit: "%"
      },
      {
        name: "maxSlope",
        type: "int",
        required: false,
        unit: "%"
      },
      {
        name: "minSlope",
        type: "int",
        required: false,
        unit: "%"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/slope-0000002479429497"
  },
  "com.huawei.lactate_threshold": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/activity.read"],
    fields: [
      {
        name: "lthrHr",
        type: "integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "lthrPace",
        type: "integer",
        required: false,
        unit: "Seconds per kilometer"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/lactat-threshold-0000002479353505"
  },
  "com.huawei.instantaneous.height": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/heightweight.read"
    ],
    fields: [
      {
        name: "height",
        type: "float",
        required: true,
        unit: "Meter"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/height-0000001131263998"
  },
  "com.huawei.instantaneous.body_weight": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/heightweight.read"
    ],
    fields: [
      {
        name: "body_weight",
        type: "float",
        required: true,
        unit: "kg"
      },
      {
        name: "bmi",
        type: "float",
        required: false,
        unit: "kg/m 2"
      },
      {
        name: "body_fat",
        type: "float",
        required: false,
        unit: "kg"
      },
      {
        name: "body_fat_rate",
        type: "float",
        required: false,
        unit: "Percentage"
      },
      {
        name: "muscle_mass",
        type: "float",
        required: false,
        unit: "kg"
      },
      {
        name: "basal_metabolism",
        type: "float",
        required: false,
        unit: "Kcal/day"
      },
      {
        name: "moisture",
        type: "float",
        required: false,
        unit: "kg"
      },
      {
        name: "moisture_rate",
        type: "float",
        required: false,
        unit: "Percentage"
      },
      {
        name: "visceral_fat_level",
        type: "float",
        required: false,
        unit: "-"
      },
      {
        name: "bone_salt",
        type: "float",
        required: false,
        unit: "kg"
      },
      {
        name: "protein_rate",
        type: "float",
        required: false,
        unit: "Percentage"
      },
      {
        name: "body_age",
        type: "int",
        required: false,
        unit: "-"
      },
      {
        name: "body_score",
        type: "float",
        required: false,
        unit: "Percentage"
      },
      {
        name: "skeletal_musclel_mass",
        type: "float",
        required: false,
        unit: "kg"
      },
      {
        name: "impedance",
        type: "float",
        required: false,
        unit: "Ohm"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/weight-0000001131423772"
  },
  "com.huawei.continuous.body_weight.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/heightweight.read"
    ],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "kg"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "kg"
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "kg"
      },
      {
        name: "last",
        type: "float",
        required: false,
        unit: "kg"
      },
      {
        name: "avg_body_fat_rate",
        type: "float",
        required: false,
        unit: "Percentage"
      },
      {
        name: "max_body_fat_rate",
        type: "float",
        required: false,
        unit: "Percentage"
      },
      {
        name: "min_body_fat_rate",
        type: "float",
        required: false,
        unit: "Percentage"
      },
      {
        name: "avg_skeletal_musclel_mass",
        type: "float",
        required: false,
        unit: "kg"
      },
      {
        name: "max_skeletal_musclel_mass",
        type: "float",
        required: false,
        unit: "kg"
      },
      {
        name: "min_skeletal_musclel_mass",
        type: "float",
        required: false,
        unit: "kg"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/weight-0000001131423772"
  },
  "com.huawei.continuous.sleep.fragment": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/sleep.read"],
    fields: [
      {
        name: "sleep_state",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-0000001131264006"
  },
  "com.huawei.sleep.on_off_bed_record": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/sleep.read"],
    fields: [
      {
        name: "onOffBedState",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/on-off-bed-state-0000001836962169"
  },
  "com.huawei.instantaneous.heart_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "bpm",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780"
  },
  "com.huawei.continuous.heart_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "last",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "minHeartrateBaseline",
        type: "integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "maxHeartrateBaseline",
        type: "integer",
        required: false,
        unit: "Beats per minute (bpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780"
  },
  "com.huawei.instantaneous.resting_heart_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "bpm",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780"
  },
  "com.huawei.continuous.resting_heart_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "last",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780"
  },
  "com.huawei.instantaneous.stress": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/stress.read"],
    fields: [
      {
        name: "score",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "grade",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "measure_type",
        type: "int",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stress-0000001177423529"
  },
  "com.huawei.instantaneous.stress.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/stress.read"],
    fields: [
      {
        name: "avg",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "max",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "min",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "last",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "measure_count",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stress-0000001177423529"
  },
  "com.huawei.instantaneous.blood_glucose": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodglucose.read"
    ],
    fields: [
      {
        name: "level",
        type: "float",
        required: true,
        unit: "mmol/L"
      },
      {
        name: "measure_time",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-glucose-0000001177423531"
  },
  "com.huawei.cgm_blood_glucose": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodglucose.read"
    ],
    fields: [
      {
        name: "level",
        type: "float",
        required: true,
        unit: "mmol/L"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-glucose-0000001177423531"
  },
  "com.huawei.cgm_blood_glucose.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodglucose.read"
    ],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "mmol/L"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "mmol/L"
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "mmol/L"
      },
      {
        name: "last",
        type: "float",
        required: true,
        unit: "mmol/L"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-glucose-0000001177423531"
  },
  "com.huawei.instantaneous.blood_pressure": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodpressure.read"
    ],
    fields: [
      {
        name: "systolic_pressure",
        type: "float",
        required: true,
        unit: "mmHg"
      },
      {
        name: "diastolic_pressure",
        type: "float",
        required: true,
        unit: "mmHg"
      },
      {
        name: "sphygmus",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "measurement_anomaly_flag",
        type: "int",
        required: false,
        unit: "-"
      },
      {
        name: "before_measure_activities",
        type: "string",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-pressure-0000001177343449"
  },
  "com.huawei.continuous.body.blood_pressure.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodpressure.read"
    ],
    fields: [
      {
        name: "systolic_pressure_avg",
        type: "float",
        required: true,
        unit: "mmHg"
      },
      {
        name: "systolic_pressure_max",
        type: "float",
        required: true,
        unit: "mmHg"
      },
      {
        name: "systolic_pressure_min",
        type: "float",
        required: true,
        unit: "mmHg"
      },
      {
        name: "systolic_pressure_last",
        type: "float",
        required: false,
        unit: "mmHg"
      },
      {
        name: "diastolic_pressure_avg",
        type: "float",
        required: true,
        unit: "mmHg"
      },
      {
        name: "diastolic_pressure_max",
        type: "float",
        required: true,
        unit: "mmHg"
      },
      {
        name: "diastolic_pressure_min",
        type: "float",
        required: true,
        unit: "mmHg"
      },
      {
        name: "diastolic_pressure_last",
        type: "float",
        required: false,
        unit: "mmHg"
      },
      {
        name: "sphygmus_avg",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "sphygmus_max",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "sphygmus_min",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "sphygmus_last",
        type: "float",
        required: false,
        unit: "Beats per minute (bpm)"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-pressure-0000001177343449"
  },
  "com.huawei.instantaneous.spo2": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/oxygensaturation.read"
    ],
    fields: [
      {
        name: "saturation",
        type: "float",
        required: true,
        unit: "Percentage"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-oxygen-0000001131264010"
  },
  "com.huawei.continuous.spo2.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/oxygensaturation.read"
    ],
    fields: [
      {
        name: "saturation_avg",
        type: "float",
        required: true,
        unit: "Percentage"
      },
      {
        name: "saturation_max",
        type: "float",
        required: true,
        unit: "Percentage"
      },
      {
        name: "saturation_min",
        type: "float",
        required: true,
        unit: "Percentage"
      },
      {
        name: "saturation_last",
        type: "float",
        required: false,
        unit: "Percentage"
      },
      {
        name: "minOxygenSaturationBaseline",
        type: "float",
        required: false,
        unit: "Percentage"
      },
      {
        name: "maxOxygenSaturationBaseline",
        type: "float",
        required: false,
        unit: "Percentage"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-oxygen-0000001131264010"
  },
  "com.huawei.instantaneous.body.temperature": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bodytemperature.read"
    ],
    fields: [
      {
        name: "temperature",
        type: "float",
        required: true,
        unit: "Degree Celsius"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533"
  },
  "com.huawei.continuous.body.temperature.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bodytemperature.read"
    ],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Degree Celsius"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Degree Celsius"
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Degree Celsius"
      },
      {
        name: "last",
        type: "float",
        required: false,
        unit: "Degree Celsius"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533"
  },
  "com.huawei.instantaneous.skin.temperature": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bodytemperature.read"
    ],
    fields: [
      {
        name: "temperature",
        type: "float",
        required: true,
        unit: "Degree Celsius"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533"
  },
  "com.huawei.continuous.skin.temperature.statistics": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bodytemperature.read"
    ],
    fields: [
      {
        name: "avg",
        type: "float",
        required: true,
        unit: "Degree Celsius"
      },
      {
        name: "max",
        type: "float",
        required: true,
        unit: "Degree Celsius"
      },
      {
        name: "min",
        type: "float",
        required: true,
        unit: "Degree Celsius"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533"
  },
  "com.huawei.continuous.ecg_detail": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/hearthealth.read"],
    fields: [
      {
        name: "ecg_type",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "voltage_datas",
        type: "String",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/ecg-measurement-details-0000001131423786"
  },
  "com.huawei.continuous.menstrual_flow": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/reproductive.read"
    ],
    fields: [
      {
        name: "volume",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/reproductive-0000001280598445"
  },
  "com.huawei.dysmenorrhoea": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/reproductive.read"
    ],
    fields: [
      {
        name: "level",
        type: "int",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/reproductive-0000001280598445"
  },
  "com.huawei.physical_symptoms": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/reproductive.read"
    ],
    fields: [
      {
        name: "physicalSymptoms",
        type: "String",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/reproductive-0000001280598445"
  },
  "com.huawei.vo2max": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "vo2max",
        type: "int",
        required: true,
        unit: "ml/kg/min"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/vo2max-0000001279093573"
  },
  "com.huawei.vo2max.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "avg",
        type: "int",
        required: true,
        unit: "ml/kg/min"
      },
      {
        name: "max",
        type: "int",
        required: true,
        unit: "ml/kg/min"
      },
      {
        name: "min",
        type: "int",
        required: true,
        unit: "ml/kg/min"
      },
      {
        name: "last",
        type: "int",
        required: true,
        unit: "ml/kg/min"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/vo2max-0000001279093573"
  },
  "com.huawei.sleep_respiratory_detail": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "type",
        type: "int",
        required: true,
        unit: "ENUM"
      },
      {
        name: "value",
        type: "float",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-breathing-0000001399183509"
  },
  "com.huawei.sleep_respiratory_event": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "eventName",
        type: "int",
        required: true,
        unit: "ENUM"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-breathing-0000001399183509"
  },
  "com.huawei.resting_calories": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/calories.read"],
    fields: [
      {
        name: "calories",
        type: "float",
        required: true,
        unit: "Kcal"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resting-calories-0000001714018806"
  },
  "com.huawei.resting_calories.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/calories.read"],
    fields: [
      {
        name: "predictedCalories",
        type: "float",
        required: false,
        unit: "Kcal"
      },
      {
        name: "totalCalories",
        type: "float",
        required: true,
        unit: "Kcal"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resting-calories-0000001714018806"
  },
  "com.huawei.emotion": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/emotion.read"],
    fields: [
      {
        name: "emotionStatus",
        type: "int",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/emotion-0000002049029132"
  },
  "com.huawei.emotion.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/emotion.read"],
    fields: [
      {
        name: "allCount",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "happyCount",
        type: "int",
        required: false,
        unit: "-"
      },
      {
        name: "peaceCount",
        type: "int",
        required: false,
        unit: "-"
      },
      {
        name: "unHappyCount",
        type: "int",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/emotion-0000002049029132"
  },
  "com.huawei.heart_rate_variability": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/heartrate.read"],
    fields: [
      {
        name: "heartRateVariabilityRMSSD",
        type: "int",
        required: false,
        unit: "Millisecond"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-heart-rate-variability-0000002258349489"
  },
  "com.huawei.instantaneous.breathe_rate": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "breatheRate",
        type: "int",
        required: true,
        unit: "Times/minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-breathe-rate-0000002223400302"
  },
  "com.huawei.continuous.breathe_rate.statistics": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "maxBreatheRate",
        type: "int",
        required: true,
        unit: "Times/minute"
      },
      {
        name: "minBreatheRate",
        type: "int",
        required: true,
        unit: "Times/minute"
      },
      {
        name: "avgBreatheRate",
        type: "int",
        required: true,
        unit: "Times/minute"
      },
      {
        name: "minBreathrateBaseline",
        type: "int",
        required: false,
        unit: "Times/minute"
      },
      {
        name: "maxBreathrateBaseline",
        type: "int",
        required: false,
        unit: "Times/minute"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-breathe-rate-0000002223400302"
  },
  "com.huawei.jumping_rope.statistics": {
    documentedReadScopes: [],
    fields: [
      {
        name: "skipNum",
        type: "int",
        required: true,
        unit: "Number"
      },
      {
        name: "maxSkippingTimes",
        type: "int",
        required: false,
        unit: "Number"
      },
      {
        name: "stumblingRope",
        type: "int",
        required: false,
        unit: "Number"
      },
      {
        name: "restTime",
        type: "int",
        required: false,
        unit: "Second"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/rope-jumping-0000001178078191"
  },
  "com.huawei.swimming.statistics": {
    documentedReadScopes: [],
    fields: [
      {
        name: "pullTimes",
        type: "int",
        required: true,
        unit: "Times"
      },
      {
        name: "strokeType",
        type: "int",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/swimming-0000001184462440"
  },
  "com.huawei.snowboarding.statistics": {
    documentedReadScopes: [],
    fields: [
      {
        name: "startGpsPointIndex",
        type: "int",
        required: false,
        unit: "Point"
      },
      {
        name: "endGpsPointIndex",
        type: "int",
        required: false,
        unit: "Point"
      },
      {
        name: "cableStartGpsPointIndex",
        type: "int",
        required: false,
        unit: "Point"
      },
      {
        name: "cableEndGpsPointIndex",
        type: "int",
        required: false,
        unit: "Point"
      },
      {
        name: "slopeDegree",
        type: "float",
        required: false,
        unit: "Degree"
      },
      {
        name: "slopePercent",
        type: "float",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/skiing-0000001184780916"
  },
  "com.huawei.golf_area.statistics": {
    documentedReadScopes: [],
    fields: [
      {
        name: "hole",
        type: "int",
        required: true,
        unit: "N/A"
      },
      {
        name: "par",
        type: "int",
        required: true,
        unit: "Stroke"
      },
      {
        name: "swingCount",
        type: "int",
        required: true,
        unit: "Stroke"
      },
      {
        name: "handicap",
        type: "int",
        required: false,
        unit: "Stroke"
      },
      {
        name: "putter",
        type: "int",
        required: false,
        unit: "Stroke"
      },
      {
        name: "penalty",
        type: "int",
        required: false,
        unit: "Stroke"
      },
      {
        name: "fairwayHit",
        type: "int",
        required: false,
        unit: "N/A"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/golf-0000001229820575"
  },
  "com.huawei.continuous.ecg_record": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/hearthealth.read"],
    fields: [
      {
        name: "ecg_type",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "avg_heart_rate",
        type: "float",
        required: true,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "ecg_arrhythmia_type",
        type: "long",
        required: false,
        unit: "-"
      },
      {
        name: "user_symptom",
        type: "long",
        required: false,
        unit: "-"
      },
      {
        name: "sampling_frequency",
        type: "int",
        required: false,
        unit: "Hz"
      },
      {
        name: "ecg_algorithm_version",
        type: "String",
        required: false,
        unit: "-"
      },
      {
        name: "ecg_data_sources",
        type: "String",
        required: false,
        unit: "-"
      },
      {
        name: "ecg_data_length",
        type: "int",
        required: false,
        unit: "-"
      },
      {
        name: "package_name",
        type: "String",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/ecg-measurement-record-0000001131831084"
  },
  "com.huawei.health.record.sleep": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/sleep.read"],
    fields: [
      {
        name: "fall_asleep_time",
        type: "long",
        required: true,
        unit: "Millisecond"
      },
      {
        name: "wakeup_time",
        type: "long",
        required: true,
        unit: "Millisecond"
      },
      {
        name: "all_sleep_time",
        type: "int",
        required: true,
        unit: "Minute"
      },
      {
        name: "light_sleep_time",
        type: "int",
        required: false,
        unit: "Minute"
      },
      {
        name: "deep_sleep_time",
        type: "int",
        required: false,
        unit: "Minute"
      },
      {
        name: "dream_time",
        type: "int",
        required: false,
        unit: "Minute"
      },
      {
        name: "awake_time",
        type: "int",
        required: false,
        unit: "Minute"
      },
      {
        name: "wakeup_count",
        type: "int",
        required: false,
        unit: "Number"
      },
      {
        name: "deep_sleep_part",
        type: "int",
        required: false,
        unit: "Score"
      },
      {
        name: "sleep_score",
        type: "int",
        required: false,
        unit: "Score"
      },
      {
        name: "go_bed_time",
        type: "long",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "prepare_sleep_time",
        type: "long",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "off_bed_time",
        type: "long",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "sleep_type",
        type: "int",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-record-0000001177830493"
  },
  "com.huawei.health.record.tachycardia": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/hearthealth.read"],
    fields: [
      {
        name: "threshold",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "avg_heart_rate",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "max_heart_rate",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "min_heart_rate",
        type: "float",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/tachycardia-bradycardia-0000001131990854"
  },
  "com.huawei.health.record.bradycardia": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/hearthealth.read"],
    fields: [
      {
        name: "threshold",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "avg_heart_rate",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "max_heart_rate",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "min_heart_rate",
        type: "float",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/tachycardia-bradycardia-0000001131990854"
  },
  "com.huawei.health.record.menstrual_cycle": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/reproductive.read"
    ],
    fields: [
      {
        name: "recordDay",
        type: "int",
        required: true,
        unit: "Day"
      },
      {
        name: "status",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "subStatus",
        type: "int",
        required: true,
        unit: "-"
      },
      {
        name: "timeZone",
        type: "string",
        required: true,
        unit: "-"
      },
      {
        name: "remarks",
        type: "string",
        required: false,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/menstrual-cycle-0000001207140290"
  },
  "com.huawei.health.record.ventilator": {
    documentedReadScopes: ["https://www.huawei.com/healthkit/pulmonary.read"],
    fields: [
      {
        name: "sysMode",
        type: "int",
        required: true,
        unit: "ENUM"
      },
      {
        name: "sysSessionDate",
        type: "long",
        required: true,
        unit: "ms"
      },
      {
        name: "eventAhi",
        type: "float",
        required: true,
        unit: "Times per hour"
      },
      {
        name: "sysDuration",
        type: "int",
        required: false,
        unit: "Minutes"
      },
      {
        name: "lumisTidvolMedian",
        type: "float",
        required: false,
        unit: "ml"
      },
      {
        name: "lumisTidvol95",
        type: "float",
        required: false,
        unit: "ml"
      },
      {
        name: "lumisTidvolMax",
        type: "float",
        required: false,
        unit: "ml"
      },
      {
        name: "clinicalRespRateMedian",
        type: "float",
        required: false,
        unit: "Breath"
      },
      {
        name: "clinicalRespRate95",
        type: "float",
        required: false,
        unit: "Breath"
      },
      {
        name: "clinicalRespRateMax",
        type: "float",
        required: false,
        unit: "Breath"
      },
      {
        name: "lumisIeratioMedian",
        type: "float",
        required: false,
        unit: "-"
      },
      {
        name: "lumisIeratioQuantile95",
        type: "float",
        required: false,
        unit: "-"
      },
      {
        name: "lumisIeratioMax",
        type: "float",
        required: false,
        unit: "-"
      },
      {
        name: "maskOff",
        type: "int",
        required: false,
        unit: "Breath"
      },
      {
        name: "hypoventilationIndex",
        type: "float",
        required: false,
        unit: "Times per hour"
      },
      {
        name: "obstructiveApneaIndex",
        type: "float",
        required: false,
        unit: "Times per hour"
      },
      {
        name: "pressureBelow95",
        type: "float",
        required: false,
        unit: "cmH2O"
      },
      {
        name: "hypoventilationEventTimes",
        type: "int",
        required: false,
        unit: "Breath"
      },
      {
        name: "snoringEventTimes",
        type: "int",
        required: false,
        unit: "Breath"
      },
      {
        name: "obstructiveApneaEventTimes",
        type: "int",
        required: false,
        unit: "Breath"
      },
      {
        name: "centerApneaEventTimes",
        type: "int",
        required: false,
        unit: "Breath"
      },
      {
        name: "airflowLimitEventTimes",
        type: "int",
        required: false,
        unit: "Breath"
      },
      {
        name: "massiveLeakEventTimes",
        type: "int",
        required: false,
        unit: "Breath"
      },
      {
        name: "unknowEventTimes",
        type: "int",
        required: false,
        unit: "Breath"
      },
      {
        name: "allEventTimes",
        type: "int",
        required: false,
        unit: "Breath"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-breathing-record-0000001399223505"
  },
  "com.huawei.health.record.lowSpo2Alert": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/oxygensaturation.read"
    ],
    fields: [
      {
        name: "threshold",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "maxSpO2",
        type: "float",
        required: true,
        unit: "-"
      },
      {
        name: "minSpO2",
        type: "float",
        required: true,
        unit: "-"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/bradycardia-0000001769443353"
  },
  "com.huawei.health.record.dynamic_bp": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bloodpressure.read"
    ],
    fields: [
      {
        name: "planID",
        type: "string",
        required: false,
        unit: "N/A"
      },
      {
        name: "planStartTime",
        type: "Long",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "planEndTime",
        type: "Long",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "planActualTime",
        type: "Long",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "planStatus",
        type: "Integer",
        required: false,
        unit: "N/A"
      },
      {
        name: "gasBagType",
        type: "Integer",
        required: false,
        unit: "N/A"
      },
      {
        name: "sleepStartTime",
        type: "Long",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "sleepEndTime",
        type: "Long",
        required: false,
        unit: "Millisecond"
      },
      {
        name: "validCntAll",
        type: "Integer",
        required: false,
        unit: "Number"
      },
      {
        name: "cntAll",
        type: "Integer",
        required: false,
        unit: "Number"
      },
      {
        name: "maxSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "maxDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "maxHeartRateAll",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "midSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "midDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "midHeartRateAll",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "minSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "minDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "minHeartRateAll",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "avgSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "avgDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "avgHeartRateAll",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "stdSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "stdDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "stdHeartRateAll",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "coefSystolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "coefDiastolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "coefHeartRateAll",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "loadSystolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "loadDiastolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "dropSystolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "dropDiastolicBpAll",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "peakSystolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "peakDiastolicBpAll",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "validCntWake",
        type: "Integer",
        required: false,
        unit: "Number"
      },
      {
        name: "cntWake",
        type: "Integer",
        required: false,
        unit: "Number"
      },
      {
        name: "maxSystolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "maxDiastolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "maxHeartRateWake",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "midSystolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "midDiastolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "midHeartRateWake",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "minSystolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "minDiastolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "minHeartRateWake",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "avgSystolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "avgDiastolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "avgHeartRateWake",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "stdSystolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "stdDiastolicBpWake",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "stdHeartRateWake",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "coefSystolicBpWake",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "coefDiastolicBpWake",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "coefHeartRateWake",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "loadSystolicBpWake",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "loadDiastolicBpWake",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "validCntSleep",
        type: "Integer",
        required: false,
        unit: "Number"
      },
      {
        name: "cntSleep",
        type: "Integer",
        required: false,
        unit: "Number"
      },
      {
        name: "maxSystolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "maxDiastolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "maxHeartRateSleep",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "midSystolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "midDiastolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "midHeartRateSleep",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "minSystolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "minDiastolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "minHeartRateSleep",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "avgSystolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "avgDiastolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "avgHeartRateSleep",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "stdSystolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "stdDiastolicBpSleep",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "stdHeartRateSleep",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "coefSystolicBpSleep",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "coefDiastolicBpSleep",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "coefHeartRateSleep",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "loadSystolicBpSleep",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "loadDiastolicBpSleep",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "validCntWakeTwo",
        type: "Integer",
        required: false,
        unit: "Number"
      },
      {
        name: "cntWakeTwo",
        type: "Integer",
        required: false,
        unit: "Number"
      },
      {
        name: "maxSystolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "maxDiastolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "maxHeartRateWakeTwo",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "midSystolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "midDiastolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "midHeartRateWakeTwo",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "minSystolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "minDiastolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "minHeartRateWakeTwo",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "avgSystolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "avgDiastolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "avgHeartRateWakeTwo",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "stdSystolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "stdDiastolicBpWakeTwo",
        type: "Integer",
        required: false,
        unit: "mmHg"
      },
      {
        name: "stdHeartRateWakeTwo",
        type: "Integer",
        required: false,
        unit: "Beats per minute (bpm)"
      },
      {
        name: "coefSystolicBpWakeTwo",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "coefDiastolicBpWakeTwo",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "coefHeartRateWakeTwo",
        type: "Double",
        required: false,
        unit: "N/A"
      },
      {
        name: "extendData",
        type: "String",
        required: false,
        unit: "N/A"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-ambulatory-blood-pressure-report-0000001993911536"
  },
  "com.huawei.health.record.hyperthermia": {
    documentedReadScopes: [
      "https://www.huawei.com/healthkit/bodytemperature.read"
    ],
    fields: [
      {
        name: "highBodyTemperatureAlarm",
        type: "float",
        required: true,
        unit: "N/A"
      }
    ],
    source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/hyperthermia-0000002047577688"
  }
};

// src/integrations/huawei/cloud/client.ts
var huaweiHealthOrigin = "https://health-api.cloud.huawei.com";
var huaweiLoginOrigin = "https://oauth-login.cloud.huawei.com";
var huaweiTokenInfoOrigin = "https://oauth-api.cloud.huawei.com";
function hwText(v, max = 1e3) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v))
    throw new CloudError("invalid-input");
  return v;
}
function hwInteger(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max)
    throw new CloudError("invalid-input");
  return v;
}
function hwObject(v) {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new CloudError("protocol");
  return v;
}
var day = 864e5;
var epoch2000 = 946684800000000000n;
var epoch2100 = 4102444800000000000n;
var dataType = (v) => {
  const s = hwText(v, 300);
  if (!/^[A-Za-z][A-Za-z0-9_.-]*$/.test(s))
    throw new CloudError("invalid-input");
  return s;
};
var pathId = (v) => {
  const s = hwText(v, 2e3);
  if (s === "." || s === "..") throw new CloudError("invalid-input");
  return encodeURIComponent(s);
};
var values = (v, check, max = 20) => {
  if (!Array.isArray(v) || !v.length || v.length > max)
    throw new CloudError("invalid-input");
  return v.map(check);
};
var cursor = (v) => hwText(v, 1e3);
function nano(v) {
  if (typeof v !== "string" && typeof v !== "bigint")
    throw new CloudError("invalid-input");
  const s = String(v);
  if (!/^\d{19}$/.test(s) || BigInt(s) < epoch2000 || BigInt(s) >= epoch2100)
    throw new CloudError("invalid-input");
  return s;
}
function huaweiNanoseconds(ms) {
  return nano(BigInt(hwInteger(ms)) * 1000000n);
}
function nanoRange(input) {
  const start = nano(input.startTime), end = nano(input.endTime);
  if (BigInt(end) <= BigInt(start) || BigInt(end) - BigInt(start) > 31n * 86400000000000n)
    throw new CloudError("invalid-input");
  return { startTime: start, endTime: end };
}
function range(input, maxDays) {
  const start = hwInteger(input.fromMs, 13885056e5, 9999999999999), end = hwInteger(
    input.toMs,
    start + 1,
    Math.min(9999999999999, start + maxDays * day)
  );
  return { startTime: start, endTime: end };
}
function calendar(v) {
  const s = hwText(v, 8);
  if (!/^\d{8}$/.test(s) || s < "20140101")
    throw new CloudError("invalid-input");
  const iso = s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6);
  const t = Date.parse(iso + "T00:00:00Z");
  if (!Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== iso)
    throw new CloudError("invalid-input");
  return s;
}
var zone = (v) => {
  const s = hwText(v, 5);
  if (!/^[+-](?:0\d|1[0-4])[0-5]\d$/.test(s) || Number(s.slice(1, 3)) === 14 && s.slice(3) !== "00")
    throw new CloudError("invalid-input");
  return s;
};
function days(input) {
  const start = calendar(input.startDay), end = calendar(input.endDay), parse = (s) => Date.parse(s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6));
  if (end < start || parse(end) - parse(start) > 31 * day)
    throw new CloudError("invalid-input");
  return { startDay: start, endDay: end, timeZone: zone(input.timeZone) };
}
function page(input = {}, max = 2e3) {
  return {
    ...input.limit === void 0 ? {} : { limit: hwInteger(input.limit, 0, max) },
    ...input.cursor === void 0 ? {} : { cursor: cursor(input.cursor) }
  };
}
function selectors(input) {
  return values(input, (p) => {
    if (p.dataTypeName === void 0 === (p.dataCollectorId === void 0))
      throw new CloudError("invalid-input");
    return p.dataTypeName === void 0 ? { dataCollectorId: hwText(p.dataCollectorId, 2e3) } : { dataTypeName: dataType(p.dataTypeName) };
  });
}
function grouping(g) {
  if (g.duration === void 0 === (g.groupPeriod === void 0))
    throw new CloudError("invalid-input");
  if (g.duration !== void 0) return { duration: hwInteger(g.duration, 1) };
  const p = g.groupPeriod;
  if (!["day", "week", "month"].includes(p.unit))
    throw new CloudError("invalid-input");
  return {
    groupPeriod: {
      timeZone: zone(p.timeZone),
      unit: p.unit,
      value: hwInteger(p.value, 1)
    }
  };
}
function validateLongs(value) {
  if (Array.isArray(value)) for (const v of value) validateLongs(v);
  else if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) {
      if (/^(?:startTime|endTime|modifyTime|lastUpdateTime|longValue|sectionTime|deauthorizedTime)$/.test(
        k
      ) && typeof v === "number" && !Number.isSafeInteger(v))
        throw new CloudError("protocol");
      validateLongs(v);
    }
}
function createHuaweiClient(options) {
  const token = hwText(options.accessToken, 16384), clientId = hwText(options.clientId, 128), version = hwText(options.appVersion, 128), request = options.request, signal = options.signal, trace = options.traceId;
  if (typeof request !== "function" || trace !== void 0 && typeof trace !== "function" || /[\s]/.test(token + clientId + version))
    throw new CloudError("invalid-input");
  const read = async (path, query = {}, body, contentType = "application/json") => {
    if (signal?.aborted) throw new CloudError("closed");
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(query))
      for (const item of Array.isArray(value) ? value : [value])
        search.append(key, String(item));
    const response = await request({
      url: huaweiHealthOrigin + "/healthkit/v2" + path + (search.size ? "?" + search : ""),
      method: body === void 0 ? "GET" : "POST",
      headers: {
        authorization: "Bearer " + token,
        "content-type": contentType,
        "x-client-id": clientId,
        "x-version": version,
        ...trace ? { "x-caller-trace-id": hwText(trace(), 128) } : {}
      },
      ...body === void 0 ? {} : { body: JSON.stringify(body) },
      numericMode: "lossless-integers"
    });
    if (signal?.aborted) throw new CloudError("closed");
    const raw = json(response.data);
    validateLongs(raw);
    if (!Array.isArray(raw)) {
      const row = hwObject(raw);
      if (row.error !== void 0 || row.errorCode !== void 0 && row.errorCode !== 0 || row.resultCode !== void 0 && row.resultCode !== 0)
        throw new CloudError("provider-error");
    }
    if (response.headers["x-health-app-privacy"] === "2")
      throw new CloudError("forbidden");
    return response;
  };
  const arrayResponse = async (result, field, max = 1e4) => {
    const r = await result, a = hwObject(r.data)[field];
    if (!Array.isArray(a) || a.length > max) throw new CloudError("protocol");
    for (const x of a) hwObject(x);
    return r;
  };
  return Object.freeze({
    collectors: Object.freeze({
      list: (input = {}) => arrayResponse(
        read("/dataCollectors", {
          ...input.dataTypeName === void 0 ? {} : { dataTypeName: dataType(input.dataTypeName) },
          ...input.cursor === void 0 ? {} : { cursor: cursor(input.cursor) }
        }),
        "dataCollector"
      ),
      get: (id) => read("/dataCollectors/" + pathId(id))
    }),
    samples: Object.freeze({
      /** Collector change log; deletion entries stay native. Cursor lifetime/expiry must be handled by the host. */
      history: (id, input = {}) => read(
        "/dataCollectors/" + pathId(id) + "/sampleSets/history",
        page(input, 1e3)
      ),
      /** Exact collector data, with 19-digit nanosecond window and native pagination. */
      get: (id, input) => {
        const t = nanoRange(input);
        return arrayResponse(
          read(
            "/dataCollectors/" + pathId(id) + "/sampleSets/" + t.startTime + "-" + t.endTime,
            page(input)
          ),
          "samplePoints",
          2e3
        );
      },
      /** Native convergence rules apply; this is not a promise of unmodified hardware samples. At most 30 days. */
      details: (input) => arrayResponse(
        read(
          "/sampleSet:polymerize",
          {},
          {
            ...range(input, 30),
            polymerizeWith: selectors(input.polymerizeWith)
          }
        ),
        "group"
      ),
      statistics: (input) => arrayResponse(
        read(
          "/sampleSet:polymerize",
          {},
          {
            ...range(input, 31),
            polymerizeWith: selectors(input.polymerizeWith),
            ...input.groupByTime === void 0 ? {} : { groupByTime: grouping(input.groupByTime) }
          }
        ),
        "group"
      ),
      daily: (input) => arrayResponse(
        read(
          "/sampleSet:dailyPolymerize",
          {},
          { ...days(input), dataTypes: values(input.dataTypes, dataType) }
        ),
        "group"
      ),
      /** Availability of a type on this route is narrower than the complete native data-type catalog. */
      latest: async (dataTypes) => {
        const r = await read(
          "/sampleSets/latestSamplePoint",
          { dataType: values(dataTypes, dataType) }
        );
        hwObject(r.data.samplePoints);
        return r;
      },
      /** Requires Huawei Health >=14.0.8.300. Native summary boundaries are milliseconds. */
      dailyActivity: (input) => arrayResponse(
        read(
          "/sampleSet:dailyActivitySummary",
          {},
          days(input)
        ),
        "dailyActivitySummary"
      )
    }),
    activities: Object.freeze({
      /** Cursor continuations do not resend the initial window. Omitting sourceType excludes manually entered workouts upstream. */
      list: async (input) => {
        const q = input.cursor === void 0 ? range(input, 31) : { cursor: cursor(input.cursor) };
        if (input.cursor !== void 0 && (input.fromMs !== void 0 || input.toMs !== void 0))
          throw new CloudError("invalid-input");
        if (input.order !== void 0) {
          if (input.order !== "endTimeDesc")
            throw new CloudError("invalid-input");
          q.order = input.order;
        }
        if (input.activityType !== void 0)
          q.activityType = values(
            input.activityType,
            (v) => hwInteger(v, 0, 65535),
            1e3
          );
        if (input.detailDataType !== void 0)
          q.detailDataType = values(input.detailDataType, dataType);
        if (input.sourceType !== void 0)
          q.sourceType = values(input.sourceType, (v) => hwInteger(v, 0, 5), 6);
        const r = await read("/activityRecords", q);
        for (const k of ["activityRecord", "deletedActivityRecord"])
          if (r.data[k] !== void 0) {
            if (!Array.isArray(r.data[k]) || r.data[k].length > 1e4)
              throw new CloudError("protocol");
          }
        if (r.data.hasMoreData !== void 0 && typeof r.data.hasMoreData !== "boolean" || r.data.hasMoreData && !r.data.cursor)
          throw new CloudError("protocol");
        return r;
      }
    }),
    healthRecords: Object.freeze({
      list: (input) => arrayResponse(
        read("/healthRecords", {
          ...nanoRange(input),
          dataType: dataType(input.dataType),
          ...input.subDataType === void 0 ? {} : { subDataType: values(input.subDataType, dataType) }
        }),
        "healthRecords"
      ),
      forCollector: (id, input) => arrayResponse(
        read(
          "/dataCollectors/" + pathId(id) + "/healthRecords",
          { ...nanoRange(input), ...page(input) }
        ),
        "healthRecords",
        2e3
      )
    }),
    profile: Object.freeze({
      privacy: async () => {
        const r = await read("/profile/privacyRecords");
        if (![1, 2, 3].includes(r.data.opinion))
          throw new CloudError("protocol");
        return r;
      },
      scopes: (lang) => read("/consents/" + pathId(clientId), {
        lang: hwText(lang, 32)
      }),
      basic: () => read("/user/basicInfos")
    }),
    goals: (id) => {
      if (!["900200006", "900200007", "900200008", "900200009"].includes(id))
        throw new CloudError("invalid-input");
      return read("/sampleConfigs", { type: "9002", id });
    },
    subscriptions: Object.freeze({
      list: async () => {
        const r = await read("/subscriptions"), rows = Array.isArray(r.data) ? r.data : hwObject(r.data).subscriptions;
        if (!Array.isArray(rows) || rows.length > 1e4)
          throw new CloudError("protocol");
        for (const row of rows) hwObject(row);
        return r;
      },
      achievements: (id) => arrayResponse(
        read(
          "/subscriptions/" + pathId(id) + "/achievedRecord"
        ),
        "achieveRecords"
      )
    }),
    /** Upstream asks callers to wait at least 5 minutes between sync-receipt checks. This client installs no timer. */
    sync: Object.freeze({
      latest: () => read(
        "/cloudSyncMessages/receipts",
        { dataType: "all" },
        void 0,
        "application/xml"
      )
    }),
    performance: Object.freeze({
      /** Special access required, beyond having a token with sportsability.read. */
      latest: (timeZone) => read("/athleticPerformance/latest", {
        timeZone: zone(timeZone)
      }),
      history: (input) => {
        const q = days(input);
        if (input.types !== void 0)
          q.types = values(
            input.types,
            (v) => {
              if (!["runningAbility", "condition", "fitness", "fatigue"].includes(
                v
              ))
                throw new CloudError("invalid-input");
              return v;
            },
            4
          );
        return read("/athleticPerformance", q);
      }
    }),
    trends: Object.freeze({
      /** Public reference currently restricts language to zh-CN and requires special access. */
      get: (input) => arrayResponse(
        read("/healthTrends", {
          dataType: dataType(input.dataType),
          lang: "zh-CN",
          timeZone: zone(input.timeZone)
        }),
        "healthTrendReports"
      )
    }),
    reports: Object.freeze({
      /** Special access required. These native scores are never recomputed as measurements. */
      get: (input) => arrayResponse(
        read("/sportReports", {
          activityType: values(
            input.activityType,
            (v) => {
              if (![
                "walking",
                "running",
                "cycling",
                "jumping",
                "cumulative"
              ].includes(v))
                throw new CloudError("invalid-input");
              return v;
            },
            5
          ),
          ...input.timeZone === void 0 ? {} : { timeZone: zone(input.timeZone) }
        }),
        "sportReports"
      )
    })
  });
}

// src/integrations/huawei/cloud/auth.ts
import { CloudError as CloudError2 } from "./helpers.js";
var huaweiScopePrefix = "https://www.huawei.com/healthkit/";
function huaweiReadScopes(values2) {
  if (!Array.isArray(values2) || !values2.length || values2.length > 64)
    throw new CloudError2("invalid-input");
  const result = [
    ...new Set(
      values2.map((s) => {
        hwText(s, 300);
        if (s !== "openid" && !/^https:\/\/www\.huawei\.com\/healthkit\/[A-Za-z0-9_/.-]+\.read$/.test(
          s
        ))
          throw new CloudError2("invalid-input");
        return s;
      })
    )
  ].sort();
  return Object.freeze(result);
}
function createHuaweiOAuth(options) {
  const clientId = hwText(options.clientId, 128), secret = hwText(options.clientSecret, 16384), redirect = hwText(options.redirectUri, 2048), ceiling = huaweiReadScopes(["openid", ...options.scopes]);
  const url = new URL(redirect);
  if (url.username || url.password || url.hash || url.protocol !== "https:" && !(url.protocol === "http:" && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)))
    throw new CloudError2("invalid-input");
  const config = Object.freeze({
    authorizationUrl: huaweiLoginOrigin + "/oauth2/v3/authorize",
    clientId,
    redirectUri: redirect,
    scopes: ceiling,
    authorizationParameters: Object.freeze({ access_type: "offline" }),
    pkce: Object.freeze({
      unsupportedReason: "Huawei public confidential Health Service Kit authorization reference does not document S256 enforcement."
    })
  });
  const info = async (request, accessToken) => {
    const response = await request({
      url: huaweiTokenInfoOrigin + "/rest.php?nsp_fmt=JSON&nsp_svc=huawei.oauth2.user.getTokenInfo",
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        access_token: hwText(accessToken, 16384),
        open_id: "OPENID"
      }).toString()
    });
    const row = hwObject(response.data);
    if (row.client_id !== clientId || typeof row.open_id !== "string" || !row.open_id || row.error !== void 0 || row.error_code !== void 0)
      throw new CloudError2("unauthorized");
    hwText(row.open_id, 1e3);
    hwInteger(row.expire_in, 1);
    return response;
  };
  const token = async (ctx, form, previous) => {
    const r = await ctx.request({
      url: huaweiLoginOrigin + "/oauth2/v3/token",
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        ...form,
        client_id: clientId,
        client_secret: secret
      }).toString()
    });
    const raw = hwObject(r.data);
    if (raw.token_type !== "Bearer" || typeof raw.scope !== "string")
      throw new CloudError2("protocol");
    const access = hwText(raw.access_token, 16384), grants = huaweiReadScopes(raw.scope.split(/\s+/).filter(Boolean));
    if (grants.some((s) => !ceiling.includes(s)) || !grants.includes("openid"))
      throw new CloudError2("forbidden");
    if (previous && grants.some((s) => !previous.scopes.includes(s)))
      throw new CloudError2("forbidden");
    let subject, expires = hwInteger(raw.expires_in ?? 3600, 1, 31536e3);
    if (previous) {
      const p = hwObject(previous.providerData);
      if (p.clientId !== clientId || p.subject !== ctx.target.providerUserId)
        throw new CloudError2("forbidden");
      subject = hwText(p.subject, 512);
    } else {
      const verified = (await info(ctx.request, access)).data, actual = huaweiReadScopes(
        (verified.scope ?? "").split(/\s+/).filter(Boolean)
      );
      if (actual.length !== grants.length || actual.some((s) => !grants.includes(s)) || ctx.target.providerUserId !== void 0 && verified.open_id !== ctx.target.providerUserId)
        throw new CloudError2("forbidden");
      subject = hwText(verified.open_id, 512);
      expires = Math.min(expires, verified.expire_in);
    }
    return {
      kind: "oauth2",
      accessToken: access,
      ...raw.refresh_token === void 0 ? previous?.refreshToken ? { refreshToken: previous.refreshToken } : {} : { refreshToken: hwText(raw.refresh_token, 16384) },
      expiresAtMs: hwInteger(ctx.nowMs) + expires * 1e3,
      scopes: grants,
      providerData: { v: 1, clientId, subject }
    };
  };
  return Object.freeze({
    config,
    tokenInfo: info,
    exchange: async (ctx) => {
      if (ctx.redirectUri !== redirect || ctx.verifier !== void 0 || ctx.requestedScopes.some((s) => !ceiling.includes(s)))
        throw new CloudError2("forbidden");
      const result = await token(ctx, {
        grant_type: "authorization_code",
        code: hwText(ctx.code, 16384),
        redirect_uri: redirect
      });
      if (result.scopes.some((s) => !ctx.requestedScopes.includes(s)))
        throw new CloudError2("forbidden");
      return result;
    },
    refresh: (ctx) => {
      if (ctx.credential.kind !== "oauth2") throw new CloudError2("forbidden");
      return token(
        ctx,
        {
          grant_type: "refresh_token",
          refresh_token: hwText(ctx.credential.refreshToken, 16384)
        },
        ctx.credential
      );
    }
  });
}

// src/integrations/huawei/cloud/notifications.ts
import {
  CloudError as CloudError3,
  parseCloudJson,
  verifyHmacSha256
} from "./helpers.js";
function hwBase64(value, max = 1024) {
  hwText(value, max * 2);
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
    value
  ))
    throw new CloudError3("invalid-input");
  let text;
  try {
    text = atob(value);
  } catch {
    throw new CloudError3("invalid-input");
  }
  if (text.length > max || btoa(text) !== value)
    throw new CloudError3("invalid-input");
  return Uint8Array.from(text, (c) => c.charCodeAt(0));
}
function createHuaweiNotificationVerifier(options) {
  const secret = hwBase64(options.secretBase64), allowed = new Set(options.allowedEventTypes.map((s) => hwText(s, 400))), age = hwInteger(options.maxAgeMs ?? 3e5, 1e3, 864e5), future = hwInteger(options.futureSkewMs ?? 3e4, 0, 3e5);
  if (!secret.length || !allowed.size || allowed.size > 256)
    throw new CloudError3("invalid-input");
  return async (input) => {
    if (!(input.body instanceof Uint8Array) || input.body.length > 65536)
      throw new CloudError3("capacity");
    let parsed;
    try {
      parsed = parseCloudJson(
        new TextDecoder("utf-8", { fatal: true }).decode(input.body)
      );
    } catch {
      throw new CloudError3("protocol");
    }
    const now = hwInteger(input.nowMs), row = hwObject(parsed), openId = hwText(row.openId, 1e3), eventType = hwText(row.eventType, 400), eventTime = hwInteger(row.eventTime, 1e12), signature = hwBase64(input.signatureBase64, 32);
    if (signature.length !== 32 || !allowed.has(eventType) || eventTime < now - age || eventTime > now + future)
      throw new CloudError3("unauthorized");
    const hex = Array.from(
      signature,
      (x) => x.toString(16).padStart(2, "0")
    ).join("");
    if (!await verifyHmacSha256(
      secret,
      new TextEncoder().encode(openId + "_" + eventType + "_" + eventTime),
      hex
    ))
      throw new CloudError3("unauthorized");
    return Object.freeze({ openId, eventType, eventTime });
  };
}

// src/integrations/huawei/cloud/provider.ts
import { CloudError as CloudError4 } from "./helpers.js";
var encoder = new TextEncoder();
var day2 = 864e5;
async function hash(value) {
  const bytes = new Uint8Array(
    await crypto.subtle.digest(
      "SHA-256",
      encoder.encode(JSON.stringify(value))
    )
  );
  return Array.from(bytes, (x) => x.toString(16).padStart(2, "0")).join("");
}
function createHuaweiProvider(options) {
  const oauth = createHuaweiOAuth(options), clientId = hwText(options.clientId, 128), id = hwText(options.id ?? "huawei", 128), version = hwText(options.appVersion, 128), floor = hwInteger(options.historyStartMs, 13885056e5), window = hwInteger(options.windowMs ?? day2, 6e4, 30 * day2), overlap = hwInteger(
    options.overlapMs ?? Math.max(window, 7 * day2),
    window,
    365 * day2
  ), interval = hwInteger(
    options.minimumSyncIntervalMs ?? 9e5,
    6e4,
    7 * day2
  ), maxPages = hwInteger(options.maxPagesPerCycle ?? 1e4, 1, 1e5);
  if (!Array.isArray(options.feeds) || !options.feeds.length || options.feeds.length > 64)
    throw new CloudError4("invalid-input");
  const feeds = /* @__PURE__ */ new Map();
  for (const f of options.feeds) {
    const metric = hwText(f.metric, 128);
    if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(metric) || feeds.has(metric) || !["samples", "health-records", "activities"].includes(f.kind))
      throw new CloudError4("invalid-input");
    const scopes = huaweiReadScopes(f.scopes);
    if (scopes.some((s) => !oauth.config.scopes.includes(s)))
      throw new CloudError4("forbidden");
    if (f.kind === "samples") hwText(f.dataTypeName, 300);
    if (f.kind === "health-records") {
      hwText(f.dataType, 300);
      if (f.subDataType !== void 0 && (!Array.isArray(f.subDataType) || f.subDataType.length > 20))
        throw new CloudError4("invalid-input");
    }
    feeds.set(
      metric,
      Object.freeze(structuredClone({ ...f, scopes: [...scopes] }))
    );
  }
  const configuration = {
    id,
    clientId,
    version,
    floor,
    window,
    overlap,
    feeds: [...feeds.values()]
  };
  let tagPromise;
  const tag = () => tagPromise ??= hash(configuration);
  const valid = (ctx) => {
    const subject = hwText(ctx.target.providerUserId, 512);
    if (ctx.credential.kind !== "oauth2") throw new CloudError4("forbidden");
    if (ctx.credential.providerData !== void 0) {
      const p = hwObject(ctx.credential.providerData);
      if (p.v !== 1 || p.clientId !== clientId || p.subject !== subject)
        throw new CloudError4("forbidden");
    }
    return subject;
  };
  const client = (ctx) => createHuaweiClient({
    request: ctx.request,
    accessToken: ctx.credential.accessToken,
    clientId,
    appVersion: version,
    signal: ctx.signal
  });
  const eventMap = options.notifications ? structuredClone(options.notifications.events) : void 0;
  if (eventMap) {
    for (const metrics of Object.values(eventMap))
      if (!Array.isArray(metrics) || !metrics.length || metrics.some((m) => !feeds.has(m)))
        throw new CloudError4("invalid-input");
  }
  const verifyEvent = options.notifications ? createHuaweiNotificationVerifier({
    secretBase64: options.notifications.secretBase64,
    allowedEventTypes: Object.keys(eventMap),
    maxAgeMs: options.notifications.maxAgeMs
  }) : void 0;
  return Object.freeze({
    id,
    environment: "production",
    origins: [huaweiHealthOrigin, huaweiLoginOrigin, huaweiTokenInfoOrigin],
    authKinds: ["oauth2"],
    oauth: oauth.config,
    metrics: Object.fromEntries(
      [...feeds].map(([metric, f]) => [
        metric,
        { scopes: f.scopes, minIntervalMs: interval }
      ])
    ),
    // Host safety budget, not a claim about a published Huawei quota. The transport also honors 429/Retry-After.
    rate: {
      app: [{ limit: 60, windowMs: 6e4 }],
      account: [{ limit: 30, windowMs: 6e4 }],
      minRequestSpacingMs: 1e3
    },
    maxConcurrency: 2,
    exchangeCode: oauth.exchange,
    refresh: oauth.refresh,
    async verify(ctx) {
      const info = (await oauth.tokenInfo(ctx.request, ctx.credential.accessToken)).data, subject = hwText(info.open_id, 512);
      if (ctx.target.providerUserId !== void 0 && ctx.target.providerUserId !== subject)
        throw new CloudError4("forbidden");
      if (ctx.credential.providerData !== void 0) {
        const p = hwObject(ctx.credential.providerData);
        if (p.clientId !== clientId || p.subject !== subject)
          throw new CloudError4("forbidden");
      }
      const scopes = huaweiReadScopes(
        (info.scope ?? "").split(/\s+/).filter(Boolean)
      );
      if (scopes.some(
        (s) => !ctx.credential.scopes.includes(s) || !oauth.config.scopes.includes(s)
      ))
        throw new CloudError4("forbidden");
      if ((await client(ctx).profile.privacy()).data.opinion !== 1)
        throw new CloudError4("forbidden");
      return { providerUserId: subject, scopes };
    },
    async fetchPage(ctx) {
      const subject = valid(ctx), feed = feeds.get(ctx.metric), fingerprint = await tag();
      if (!feed || feed.scopes.some((s) => !ctx.credential.scopes.includes(s)) || ctx.notification || ctx.nowMs <= floor)
        throw new CloudError4("forbidden");
      const fresh = (from2) => ({
        v: 1,
        tag: fingerprint,
        subject,
        metric: ctx.metric,
        cycle: "",
        anchor: ctx.nowMs,
        root: from2,
        end: Math.min(from2 + window, ctx.nowMs),
        part: 0,
        pages: 0,
        done: false,
        stack: [[from2, Math.min(from2 + window, ctx.nowMs)]],
        nativeCursor: null
      });
      let c;
      if (ctx.cursor === null) c = fresh(floor);
      else {
        const v = hwObject(ctx.cursor);
        if (v.v !== 1 || v.tag !== fingerprint || v.subject !== subject || v.metric !== ctx.metric || typeof v.done !== "boolean" || !Array.isArray(v.stack) || v.stack.length > 32 || typeof v.cycle !== "string" || !/^[a-f0-9]{64}$/.test(v.cycle) || v.nativeCursor !== null && (typeof v.nativeCursor !== "string" || !v.nativeCursor.length || v.nativeCursor.length > 1e3))
          throw new CloudError4("protocol");
        for (const k of ["anchor", "root", "end", "part", "pages"])
          hwInteger(
            v[k],
            0,
            k === "pages" ? maxPages : Number.MAX_SAFE_INTEGER
          );
        if (Number(v.root) < floor || Number(v.end) <= Number(v.root) || Number(v.end) - Number(v.root) > window || Number(v.end) > Number(v.anchor) || Number(v.anchor) > ctx.nowMs)
          throw new CloudError4("protocol");
        for (const pair of v.stack) {
          if (!Array.isArray(pair) || pair.length !== 2)
            throw new CloudError4("protocol");
          hwInteger(pair[0], Number(v.root), Number(v.end) - 1);
          hwInteger(pair[1], pair[0] + 1, Number(v.end));
        }
        c = structuredClone(v);
        if (c.done) c = fresh(Math.max(floor, c.anchor - overlap));
      }
      if (!c.cycle)
        c.cycle = await hash([fingerprint, subject, ctx.metric, c.anchor]);
      if (!c.stack.length || c.pages >= maxPages)
        throw new CloudError4("capacity");
      const [from, to] = c.stack.at(-1), api = client(ctx);
      let response;
      try {
        response = feed.kind === "samples" ? await api.samples.details({
          fromMs: from,
          toMs: to,
          polymerizeWith: [{ dataTypeName: feed.dataTypeName }]
        }) : feed.kind === "health-records" ? await api.healthRecords.list({
          startTime: huaweiNanoseconds(from),
          endTime: huaweiNanoseconds(to),
          dataType: feed.dataType,
          subDataType: feed.subDataType
        }) : await api.activities.list({
          ...feed.filters,
          ...c.nativeCursor ? { cursor: c.nativeCursor } : { fromMs: from, toMs: to }
        });
        if (encoder.encode(JSON.stringify(response.data)).length > 512 * 1024)
          throw new CloudError4("capacity");
      } catch (error) {
        if (c.nativeCursor || !(error instanceof CloudError4) || error.code !== "capacity" && error.upstreamStatus !== 413 || to - from <= 1e3)
          throw error;
        const middle = Math.floor((from + to) / 2);
        c.stack.pop();
        c.stack.push([middle, to], [from, middle]);
        c.pages++;
        return { records: [], cursor: c, hasMore: true };
      }
      const raw = response.data, row = hwObject(raw), more = feed.kind === "activities" && row.hasMoreData === true;
      if (feed.kind !== "activities" && (row.cursor || row.hasMoreData))
        throw new CloudError4("protocol");
      if (feed.kind === "samples")
        for (const group of row.group) {
          const sets = hwObject(group).sampleSet;
          if (!Array.isArray(sets) || sets.length > 20)
            throw new CloudError4("protocol");
          for (const set of sets)
            if (hwObject(set).cursor) throw new CloudError4("protocol");
        }
      const next = more ? hwText(row.cursor, 1e3) : null;
      if (more && next === c.nativeCursor) throw new CloudError4("protocol");
      const windowId = await hash([
        fingerprint,
        subject,
        ctx.metric,
        c.root,
        c.end
      ]), part = {
        kind: "huawei-window-part",
        windowId,
        cycle: c.cycle,
        part: c.part,
        fromMs: from,
        toMs: to,
        raw,
        ...response.headers["x-health-app-privacy"] === void 0 ? {} : { privacy: response.headers["x-health-app-privacy"] }
      };
      const record = async (key, data) => ({
        id: key,
        revision: await hash(data),
        data
      });
      const records = [await record(windowId + ":" + c.part, part)];
      c.part++;
      c.pages++;
      c.nativeCursor = next;
      if (!more) c.stack.pop();
      if (!c.stack.length) {
        const manifest = {
          kind: "huawei-window-manifest",
          windowId,
          cycle: c.cycle,
          parts: c.part,
          fromMs: c.root,
          toMs: c.end,
          semantics: "native-query-snapshot"
        };
        records.push(await record(windowId + ":manifest", manifest));
        if (c.end >= c.anchor) c.done = true;
        else {
          c.root = c.end;
          c.end = Math.min(c.root + window, c.anchor);
          c.part = 0;
          c.stack = [[c.root, c.end]];
        }
      }
      return { records, cursor: c, hasMore: !c.done };
    },
    ...verifyEvent ? {
      async verifyWebhook(input) {
        const event = await verifyEvent({
          body: input.body,
          signatureBase64: input.headers["x-notification-signature"],
          nowMs: input.nowMs
        });
        return {
          id: await hash(event),
          providerUserId: event.openId,
          metrics: [...eventMap[event.eventType]]
        };
      }
    } : {}
  });
}
function assembleHuaweiWindows(records) {
  if (!Array.isArray(records) || records.length > 1e5)
    throw new CloudError4("capacity");
  const parts = /* @__PURE__ */ new Map(), manifests = [];
  for (const record of records) {
    if (record.deleted || !record.data || typeof record.data !== "object" || Array.isArray(record.data))
      continue;
    const value = record.data;
    if (value.kind === "huawei-window-part") {
      let set = parts.get(value.windowId);
      if (!set) {
        set = /* @__PURE__ */ new Map();
        parts.set(value.windowId, set);
      }
      set.set(hwInteger(value.part, 0, 1e5), value);
    } else if (value.kind === "huawei-window-manifest") manifests.push(value);
  }
  return manifests.map((m) => {
    const count = hwInteger(m.parts, 1, 1e5), p = parts.get(m.windowId), active = [];
    for (let i = 0; i < count; i++) {
      const value = p?.get(i);
      if (!value || value.cycle !== m.cycle)
        return {
          ...m,
          status: "updating",
          parts: []
        };
      active.push(value);
    }
    return { ...m, status: "complete", parts: active };
  });
}

// src/integrations/huawei/cloud/subscriptions.ts
import { CloudError as CloudError5 } from "./helpers.js";
function createHuaweiSubscriptions(options) {
  const token = hwText(options.accessToken, 16384), clientId = hwText(options.clientId, 128), version = hwText(options.appVersion, 128);
  if (typeof options.request !== "function" || /\s/.test(token + clientId + version))
    throw new CloudError5("invalid-input");
  const headers = {
    authorization: "Bearer " + token,
    "content-type": "application/json",
    "x-client-id": clientId,
    "x-version": version
  };
  return Object.freeze({
    async register(input) {
      if (options.signal?.aborted) throw new CloudError5("closed");
      const subscriberId = hwText(input.subscriberId, 1e3);
      if (!Array.isArray(input.eventTypes) || !input.eventTypes.length || input.eventTypes.length > 128)
        throw new CloudError5("invalid-input");
      const events = input.eventTypes.map((e) => {
        const type = hwText(e.type, 128), subType = hwText(e.subType, 128), eventType = hwText(e.eventType, 400);
        if (!/^[A-Z_]+$/.test(type) || !/^[A-Z_]+$/.test(subType) || eventType !== type + "$" + subType && !eventType.startsWith(type + "$" + subType + "$"))
          throw new CloudError5("invalid-input");
        return {
          type,
          subType,
          eventType,
          ...e.goalInfo === void 0 ? {} : { goalInfo: e.goalInfo }
        };
      });
      const r = await options.request({
        url: huaweiHealthOrigin + "/healthkit/v2/subscriptions",
        method: "POST",
        headers,
        body: JSON.stringify({ subscriberId, eventTypes: events }),
        numericMode: "lossless-integers"
      });
      if (options.signal?.aborted) throw new CloudError5("closed");
      const rows = Array.isArray(r.data) ? r.data : hwObject(r.data).subscriptions;
      if (!Array.isArray(rows) || rows.length > 128)
        throw new CloudError5("protocol");
      return r;
    },
    async remove(subscriptionId) {
      if (options.signal?.aborted) throw new CloudError5("closed");
      const id = hwText(subscriptionId, 1e3);
      if (id === "." || id === "..") throw new CloudError5("invalid-input");
      const r = await options.request({
        url: huaweiHealthOrigin + "/healthkit/v2/subscriptions/" + encodeURIComponent(id),
        method: "DELETE",
        headers,
        allowEmptyResponse: true
      });
      if (options.signal?.aborted) throw new CloudError5("closed");
      return r;
    }
  });
}
export {
  assembleHuaweiWindows,
  createHuaweiClient,
  createHuaweiNotificationVerifier,
  createHuaweiOAuth,
  createHuaweiProvider,
  createHuaweiSubscriptions,
  huaweiDataTypes,
  huaweiHealthOrigin,
  huaweiLoginOrigin,
  huaweiNanoseconds,
  huaweiReadScopes,
  huaweiScopePrefix,
  huaweiTokenInfoOrigin,
  hwBase64,
  hwInteger,
  hwObject,
  hwText
};
