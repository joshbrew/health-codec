/** Public native type/field inventory. Scopes listed on a guide are candidates, not an AND grant rule or a model guarantee.
 * Device, region, approval and endpoint-specific restrictions still apply. Metadata is inert. */
export declare const huaweiDataTypes: {
    readonly "com.huawei.continuous.steps.delta": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/step.read"];
        readonly fields: readonly [{
            readonly name: "steps_delta";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Step";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/steps-0000001177343435";
    };
    readonly "com.huawei.continuous.steps.total": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/step.read"];
        readonly fields: readonly [{
            readonly name: "steps";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Step";
        }, {
            readonly name: "duration";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/steps-0000001177343435";
    };
    readonly "com.huawei.continuous.calories.burnt": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/calories.read"];
        readonly fields: readonly [{
            readonly name: "calories";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Kcal";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/calories-0000001177343441";
    };
    readonly "com.huawei.continuous.calories.burnt.total": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/calories.read"];
        readonly fields: readonly [{
            readonly name: "calories_total";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Kcal";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/calories-0000001177343441";
    };
    readonly "com.huawei.continuous.distance.delta": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/distance.read"];
        readonly fields: readonly [{
            readonly name: "distance_delta";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Meter";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/distance-0000001131264000";
    };
    readonly "com.huawei.continuous.distance.total": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/distance.read"];
        readonly fields: readonly [{
            readonly name: "distance";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Meter";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/distance-0000001131264000";
    };
    readonly "com.huawei.instantaneous.altitude": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/distance.read"];
        readonly fields: readonly [{
            readonly name: "altitude";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Meter";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/altitude-0000001177343443";
    };
    readonly "com.huawei.continuous.altitude.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/distance.read"];
        readonly fields: readonly [{
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Meter";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Meter";
        }, {
            readonly name: "ascent_total";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Meter";
        }, {
            readonly name: "descent_total";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Meter";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/altitude-0000001177343443";
    };
    readonly "com.huawei.continuous.exercise_intensity.v2": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/strength.read"];
        readonly fields: readonly [{
            readonly name: "exercise_type";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/middle-high-intensity-0000001131264002";
    };
    readonly "com.huawei.continuous.exercise_intensity.v2.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/strength.read"];
        readonly fields: readonly [{
            readonly name: "intensity_map";
            readonly type: "Map<Integer, Integer>";
            readonly required: true;
            readonly unit: "The key is exercise_type . Example: com.huawei.continuous.exercise_intensity.v2 . The value indicates the duration corresponding to exercise_type in the statistical period. The unit is minute.";
        }, {
            readonly name: "totalIntensity";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/middle-high-intensity-0000001131264002";
    };
    readonly "com.huawei.active_hours": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activehours.read"];
        readonly fields: readonly [{
            readonly name: "isActive";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/activehours-0000001521403798";
    };
    readonly "com.huawei.active_hours.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activehours.read"];
        readonly fields: readonly [{
            readonly name: "activeHours";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Hour";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/activehours-0000001521403798";
    };
    readonly "com.huawei.daily_activity_summary": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/dailyactivitysummary.read"];
        readonly fields: readonly [{
            readonly name: "steps";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Step";
        }, {
            readonly name: "activeCalories";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Kcal";
        }, {
            readonly name: "exerciseTime";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Minute";
        }, {
            readonly name: "activeHours";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Hour";
        }, {
            readonly name: "stepsGoal";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Step";
        }, {
            readonly name: "activeCaloriesGoal";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Kcal";
        }, {
            readonly name: "exerciseTimeGoal";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Minute";
        }, {
            readonly name: "activeHoursGoal";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Hour";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/dailyactivitysummary-0000001572243693";
    };
    readonly "com.huawei.instantaneous.speed": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "speed";
            readonly type: "float";
            readonly required: true;
            readonly unit: "m/s";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/speed-0000001131423774";
    };
    readonly "com.huawei.continuous.speed.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "m/s";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: false;
            readonly unit: "m/s";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/speed-0000001131423774";
    };
    readonly "com.huawei.instantaneous.steps.rate": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "step_rate";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Steps/min";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/cadence-0000001177423523";
    };
    readonly "com.huawei.continuous.steps.rate.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Steps/min";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Steps/min";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Steps/min";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/cadence-0000001177423523";
    };
    readonly "com.huawei.instantaneous.location.sample": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/location.read"];
        readonly fields: readonly [{
            readonly name: "latitude";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree";
        }, {
            readonly name: "longitude";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree";
        }, {
            readonly name: "precision";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Meter";
        }, {
            readonly name: "coordinate";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/location-0000001177423525";
    };
    readonly "com.huawei.location.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/location.read"];
        readonly fields: readonly [{
            readonly name: "startLat";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree";
        }, {
            readonly name: "startLon";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree";
        }, {
            readonly name: "endLat";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree";
        }, {
            readonly name: "endLon";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree";
        }, {
            readonly name: "coordinate";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/location-0000001177423525";
    };
    readonly "com.huawei.continuous.jump": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "jump_height";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Meter";
        }, {
            readonly name: "passage_duration";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Millisecond";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/jump-0000001131264004";
    };
    readonly "com.huawei.continuous.jump.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "jump_times";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Number";
        }, {
            readonly name: "avg_jump_height";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Meter";
        }, {
            readonly name: "max_jump_height";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Meter";
        }, {
            readonly name: "min_jump_height";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Meter";
        }, {
            readonly name: "avg_passage_duration";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "max_passage_duration";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "min_passage_duration";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Millisecond";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/jump-0000001131264004";
    };
    readonly "com.huawei.instantaneous.skip_speed": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "skip_speed";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Jumps per minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/rope-jumping-speed-0000001135054140";
    };
    readonly "com.huawei.continuous.skip_speed.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Jumps per minute";
        }, {
            readonly name: "max";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Jumps per minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/rope-jumping-speed-0000001135054140";
    };
    readonly "com.huawei.continuous.run.posture": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "ground_contact_time";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Millisecond";
        }, {
            readonly name: "ground_impact_acceleration";
            readonly type: "int";
            readonly required: false;
            readonly unit: "g (gravity acceleration)";
        }, {
            readonly name: "swing_angle";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Degree";
        }, {
            readonly name: "eversion_excursion";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Degree";
        }, {
            readonly name: "hang_time";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "ground_hang_time_rate";
            readonly type: "float";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "fore_foot_strike_pattern";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Contact";
        }, {
            readonly name: "hind_foot_strike_pattern";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Contact";
        }, {
            readonly name: "whole_foot_strike_pattern";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Contact";
        }, {
            readonly name: "impact_peak";
            readonly type: "float";
            readonly required: false;
            readonly unit: "BW (multiples of body weight)";
        }, {
            readonly name: "vertical_oscillation";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Centimeter";
        }, {
            readonly name: "vertical_ratio";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }, {
            readonly name: "gc_time_balance";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage (The returned data is for the left foot. For the right foot, the data is calculated as 100% minus the returned value.)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/running-posture-0000001148000958";
    };
    readonly "com.huawei.continuous.run.posture.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg_ground_contact_time";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Millisecond";
        }, {
            readonly name: "avg_ground_impact_acceleration";
            readonly type: "int";
            readonly required: false;
            readonly unit: "g (gravity acceleration)";
        }, {
            readonly name: "avg_swing_angle";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Degree";
        }, {
            readonly name: "avg_eversion_excursion";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Degree";
        }, {
            readonly name: "avg_hang_time";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "avg_ground_hang_time_rate";
            readonly type: "float";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "fore_foot_strike_pattern";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Contact";
        }, {
            readonly name: "hind_foot_strike_pattern";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Contact";
        }, {
            readonly name: "whole_foot_strike_pattern";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Contact";
        }, {
            readonly name: "avg_impact_peak";
            readonly type: "float";
            readonly required: false;
            readonly unit: "BW (multiples of body weight)";
        }, {
            readonly name: "avg_vertical_impact_rate";
            readonly type: "float";
            readonly required: false;
            readonly unit: "BW/S";
        }, {
            readonly name: "avg_gc_time_balance";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage (The returned data is for the left foot. For the right foot, the data is calculated as 100% minus the returned value.)";
        }, {
            readonly name: "avg_vertical_oscillation";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Centimeter";
        }, {
            readonly name: "avg_vertical_ratio";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/running-posture-0000001148000958";
    };
    readonly "com.huawei.instantaneous.pedaling_rate": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "rpm";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Rotations per minute (rpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/pedaling-rate-0000001181176851";
    };
    readonly "com.huawei.continuous.pedaling_rate.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Rotations per minute (rpm)";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Rotations per minute (rpm)";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Rotations per minute (rpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/pedaling-rate-0000001181176851";
    };
    readonly "com.huawei.instantaneous.wheel_rotation": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "rpm";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Rotations per minute (rpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/wheel-rotation-speed-0000001135057518";
    };
    readonly "com.huawei.instantaneous.stroke_rate": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "spm";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Strokes per minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/paddle-frequency-0000001211419771";
    };
    readonly "com.huawei.continuous.stroke_rate.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Strokes per minute";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Strokes per minute";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Strokes per minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/paddle-frequency-0000001211419771";
    };
    readonly "com.huawei.instantaneous.power.sample": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "power";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Watt (W)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/power-0000001187089202";
    };
    readonly "com.huawei.continuous.power.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Watt";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Watt";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Watt";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/power-0000001187089202";
    };
    readonly "com.huawei.analog_power": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "analogPower";
            readonly type: "integer";
            readonly required: true;
            readonly unit: "Watt (W)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/analogpower-0000002496531233";
    };
    readonly "com.huawei.analog_power.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avgAnalogPower";
            readonly type: "integer";
            readonly required: true;
            readonly unit: "Watt (W)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/analogpower-0000002496531233";
    };
    readonly "com.huawei.instantaneous.swimming.stroke_rate": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "spm";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Strokes per minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stroke-rate-0000001187247766";
    };
    readonly "com.huawei.continuous.swimming.stroke_rate.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Strokes per minute";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Strokes per minute";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Strokes per minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stroke-rate-0000001187247766";
    };
    readonly "com.huawei.instantaneous.swimming.swolf": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "swolf";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/swolf-0000001187407676";
    };
    readonly "com.huawei.continuous.swimming.swolf.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/swolf-0000001187407676";
    };
    readonly "com.huawei.resistance": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "resistanceLevel";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resistance-0000001207560594";
    };
    readonly "com.huawei.resistance.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "resistanceLevelOneLowerLimit";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "resistanceLevelTwoLowerLimit";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "resistanceLevelThreeLowerLimit";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "resistanceLevelFourLowerLimit";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "resistanceLevelFiveLowerLimit";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "resistanceLevelFiveUpperLimit";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "resistanceLevelOneTime";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Minute";
        }, {
            readonly name: "resistanceLevelTwoTime";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Minute";
        }, {
            readonly name: "resistanceLevelThreeTime";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Minute";
        }, {
            readonly name: "resistanceLevelFourTime";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Minute";
        }, {
            readonly name: "resistanceLevelFiveTime";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Minute";
        }, {
            readonly name: "maxRes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "minRes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resistance-0000001207560594";
    };
    readonly "com.huawei.instantaneous.exercise_heart_rate": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "bpm";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/exercise-heart-rate-0000001274012996";
    };
    readonly "com.huawei.continuous.exercise_heart_rate.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/exercise-heart-rate-0000001274012996";
    };
    readonly "com.huawei.recovery_heart_rate": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/heartrate.read"];
        readonly fields: readonly [{
            readonly name: "bpm";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/exercise-restore-heart-rate-0000002048850790";
    };
    readonly "com.huawei.diving_depth": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "depth";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Meter";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/depth-0000001573107653";
    };
    readonly "com.huawei.diving_depth.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Meter";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Meter";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/depth-0000001573107653";
    };
    readonly "com.huawei.water_temperature": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "temperature";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Celsius (°C)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/temperature-0000001522627260";
    };
    readonly "com.huawei.water_temperature.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Celsius (°C)";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Celsius (°C)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/temperature-0000001522627260";
    };
    readonly "com.huawei.mark_point": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "sn";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "type";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "longitude";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree";
        }, {
            readonly name: "latitude";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree";
        }, {
            readonly name: "color";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "mode";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/mark-point-0000001589132309";
    };
    readonly "com.huawei.activity.training": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "k";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "typ";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "name";
            readonly type: "String";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "id";
            readonly type: "String";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "val";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "pct";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "tgt";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "t";
            readonly type: "long";
            readonly required: true;
            readonly unit: "Millisecond";
        }, {
            readonly name: "times";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Number";
        }, {
            readonly name: "wt";
            readonly type: "float";
            readonly required: true;
            readonly unit: "kg";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/train-0000002039100420";
    };
    readonly "com.huawei.activity.training.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "finishedGroups";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Number";
        }, {
            readonly name: "trainingActionCount";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Number";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/train-0000002039100420";
    };
    readonly "com.huawei.stair_climbing": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "stairs";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sample_stair_climbing-0000002384235533";
    };
    readonly "com.huawei.stair_climbing.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "floors";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "stairs";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "avgFloorSpeed";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Floors/minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sample_stair_climbing-0000002384235533";
    };
    readonly "com.huawei.slope.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "avgSlope";
            readonly type: "int";
            readonly required: false;
            readonly unit: "%";
        }, {
            readonly name: "maxSlope";
            readonly type: "int";
            readonly required: false;
            readonly unit: "%";
        }, {
            readonly name: "minSlope";
            readonly type: "int";
            readonly required: false;
            readonly unit: "%";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/slope-0000002479429497";
    };
    readonly "com.huawei.lactate_threshold": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/activity.read"];
        readonly fields: readonly [{
            readonly name: "lthrHr";
            readonly type: "integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "lthrPace";
            readonly type: "integer";
            readonly required: false;
            readonly unit: "Seconds per kilometer";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/lactat-threshold-0000002479353505";
    };
    readonly "com.huawei.instantaneous.height": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/heightweight.read"];
        readonly fields: readonly [{
            readonly name: "height";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Meter";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/height-0000001131263998";
    };
    readonly "com.huawei.instantaneous.body_weight": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/heightweight.read"];
        readonly fields: readonly [{
            readonly name: "body_weight";
            readonly type: "float";
            readonly required: true;
            readonly unit: "kg";
        }, {
            readonly name: "bmi";
            readonly type: "float";
            readonly required: false;
            readonly unit: "kg/m 2";
        }, {
            readonly name: "body_fat";
            readonly type: "float";
            readonly required: false;
            readonly unit: "kg";
        }, {
            readonly name: "body_fat_rate";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }, {
            readonly name: "muscle_mass";
            readonly type: "float";
            readonly required: false;
            readonly unit: "kg";
        }, {
            readonly name: "basal_metabolism";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Kcal/day";
        }, {
            readonly name: "moisture";
            readonly type: "float";
            readonly required: false;
            readonly unit: "kg";
        }, {
            readonly name: "moisture_rate";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }, {
            readonly name: "visceral_fat_level";
            readonly type: "float";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "bone_salt";
            readonly type: "float";
            readonly required: false;
            readonly unit: "kg";
        }, {
            readonly name: "protein_rate";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }, {
            readonly name: "body_age";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "body_score";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }, {
            readonly name: "skeletal_musclel_mass";
            readonly type: "float";
            readonly required: false;
            readonly unit: "kg";
        }, {
            readonly name: "impedance";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Ohm";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/weight-0000001131423772";
    };
    readonly "com.huawei.continuous.body_weight.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/heightweight.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "kg";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "kg";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "kg";
        }, {
            readonly name: "last";
            readonly type: "float";
            readonly required: false;
            readonly unit: "kg";
        }, {
            readonly name: "avg_body_fat_rate";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }, {
            readonly name: "max_body_fat_rate";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }, {
            readonly name: "min_body_fat_rate";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }, {
            readonly name: "avg_skeletal_musclel_mass";
            readonly type: "float";
            readonly required: false;
            readonly unit: "kg";
        }, {
            readonly name: "max_skeletal_musclel_mass";
            readonly type: "float";
            readonly required: false;
            readonly unit: "kg";
        }, {
            readonly name: "min_skeletal_musclel_mass";
            readonly type: "float";
            readonly required: false;
            readonly unit: "kg";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/weight-0000001131423772";
    };
    readonly "com.huawei.continuous.sleep.fragment": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/sleep.read"];
        readonly fields: readonly [{
            readonly name: "sleep_state";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-0000001131264006";
    };
    readonly "com.huawei.sleep.on_off_bed_record": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/sleep.read"];
        readonly fields: readonly [{
            readonly name: "onOffBedState";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/on-off-bed-state-0000001836962169";
    };
    readonly "com.huawei.instantaneous.heart_rate": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/heartrate.read"];
        readonly fields: readonly [{
            readonly name: "bpm";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780";
    };
    readonly "com.huawei.continuous.heart_rate.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/heartrate.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "last";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "minHeartrateBaseline";
            readonly type: "integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "maxHeartrateBaseline";
            readonly type: "integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780";
    };
    readonly "com.huawei.instantaneous.resting_heart_rate": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/heartrate.read"];
        readonly fields: readonly [{
            readonly name: "bpm";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780";
    };
    readonly "com.huawei.continuous.resting_heart_rate.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/heartrate.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "last";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/heart-rate-0000001131423780";
    };
    readonly "com.huawei.instantaneous.stress": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/stress.read"];
        readonly fields: readonly [{
            readonly name: "score";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "grade";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "measure_type";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stress-0000001177423529";
    };
    readonly "com.huawei.instantaneous.stress.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/stress.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "max";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "min";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "last";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "measure_count";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/stress-0000001177423529";
    };
    readonly "com.huawei.instantaneous.blood_glucose": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bloodglucose.read"];
        readonly fields: readonly [{
            readonly name: "level";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmol/L";
        }, {
            readonly name: "measure_time";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-glucose-0000001177423531";
    };
    readonly "com.huawei.cgm_blood_glucose": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bloodglucose.read"];
        readonly fields: readonly [{
            readonly name: "level";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmol/L";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-glucose-0000001177423531";
    };
    readonly "com.huawei.cgm_blood_glucose.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bloodglucose.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmol/L";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmol/L";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmol/L";
        }, {
            readonly name: "last";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmol/L";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-glucose-0000001177423531";
    };
    readonly "com.huawei.instantaneous.blood_pressure": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bloodpressure.read"];
        readonly fields: readonly [{
            readonly name: "systolic_pressure";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmHg";
        }, {
            readonly name: "diastolic_pressure";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmHg";
        }, {
            readonly name: "sphygmus";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "measurement_anomaly_flag";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "before_measure_activities";
            readonly type: "string";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-pressure-0000001177343449";
    };
    readonly "com.huawei.continuous.body.blood_pressure.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bloodpressure.read"];
        readonly fields: readonly [{
            readonly name: "systolic_pressure_avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmHg";
        }, {
            readonly name: "systolic_pressure_max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmHg";
        }, {
            readonly name: "systolic_pressure_min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmHg";
        }, {
            readonly name: "systolic_pressure_last";
            readonly type: "float";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "diastolic_pressure_avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmHg";
        }, {
            readonly name: "diastolic_pressure_max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmHg";
        }, {
            readonly name: "diastolic_pressure_min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "mmHg";
        }, {
            readonly name: "diastolic_pressure_last";
            readonly type: "float";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "sphygmus_avg";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "sphygmus_max";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "sphygmus_min";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "sphygmus_last";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-pressure-0000001177343449";
    };
    readonly "com.huawei.instantaneous.spo2": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/oxygensaturation.read"];
        readonly fields: readonly [{
            readonly name: "saturation";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Percentage";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-oxygen-0000001131264010";
    };
    readonly "com.huawei.continuous.spo2.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/oxygensaturation.read"];
        readonly fields: readonly [{
            readonly name: "saturation_avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Percentage";
        }, {
            readonly name: "saturation_max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Percentage";
        }, {
            readonly name: "saturation_min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Percentage";
        }, {
            readonly name: "saturation_last";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }, {
            readonly name: "minOxygenSaturationBaseline";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }, {
            readonly name: "maxOxygenSaturationBaseline";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Percentage";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/blood-oxygen-0000001131264010";
    };
    readonly "com.huawei.instantaneous.body.temperature": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bodytemperature.read"];
        readonly fields: readonly [{
            readonly name: "temperature";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree Celsius";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533";
    };
    readonly "com.huawei.continuous.body.temperature.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bodytemperature.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree Celsius";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree Celsius";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree Celsius";
        }, {
            readonly name: "last";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Degree Celsius";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533";
    };
    readonly "com.huawei.instantaneous.skin.temperature": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bodytemperature.read"];
        readonly fields: readonly [{
            readonly name: "temperature";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree Celsius";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533";
    };
    readonly "com.huawei.continuous.skin.temperature.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bodytemperature.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree Celsius";
        }, {
            readonly name: "max";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree Celsius";
        }, {
            readonly name: "min";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Degree Celsius";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/body-temperature-0000001177423533";
    };
    readonly "com.huawei.continuous.ecg_detail": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/hearthealth.read"];
        readonly fields: readonly [{
            readonly name: "ecg_type";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "voltage_datas";
            readonly type: "String";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/ecg-measurement-details-0000001131423786";
    };
    readonly "com.huawei.continuous.menstrual_flow": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/reproductive.read"];
        readonly fields: readonly [{
            readonly name: "volume";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/reproductive-0000001280598445";
    };
    readonly "com.huawei.dysmenorrhoea": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/reproductive.read"];
        readonly fields: readonly [{
            readonly name: "level";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/reproductive-0000001280598445";
    };
    readonly "com.huawei.physical_symptoms": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/reproductive.read"];
        readonly fields: readonly [{
            readonly name: "physicalSymptoms";
            readonly type: "String";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/reproductive-0000001280598445";
    };
    readonly "com.huawei.vo2max": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/pulmonary.read"];
        readonly fields: readonly [{
            readonly name: "vo2max";
            readonly type: "int";
            readonly required: true;
            readonly unit: "ml/kg/min";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/vo2max-0000001279093573";
    };
    readonly "com.huawei.vo2max.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/pulmonary.read"];
        readonly fields: readonly [{
            readonly name: "avg";
            readonly type: "int";
            readonly required: true;
            readonly unit: "ml/kg/min";
        }, {
            readonly name: "max";
            readonly type: "int";
            readonly required: true;
            readonly unit: "ml/kg/min";
        }, {
            readonly name: "min";
            readonly type: "int";
            readonly required: true;
            readonly unit: "ml/kg/min";
        }, {
            readonly name: "last";
            readonly type: "int";
            readonly required: true;
            readonly unit: "ml/kg/min";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/vo2max-0000001279093573";
    };
    readonly "com.huawei.sleep_respiratory_detail": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/pulmonary.read"];
        readonly fields: readonly [{
            readonly name: "type";
            readonly type: "int";
            readonly required: true;
            readonly unit: "ENUM";
        }, {
            readonly name: "value";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-breathing-0000001399183509";
    };
    readonly "com.huawei.sleep_respiratory_event": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/pulmonary.read"];
        readonly fields: readonly [{
            readonly name: "eventName";
            readonly type: "int";
            readonly required: true;
            readonly unit: "ENUM";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-breathing-0000001399183509";
    };
    readonly "com.huawei.resting_calories": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/calories.read"];
        readonly fields: readonly [{
            readonly name: "calories";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Kcal";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resting-calories-0000001714018806";
    };
    readonly "com.huawei.resting_calories.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/calories.read"];
        readonly fields: readonly [{
            readonly name: "predictedCalories";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Kcal";
        }, {
            readonly name: "totalCalories";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Kcal";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/resting-calories-0000001714018806";
    };
    readonly "com.huawei.emotion": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/emotion.read"];
        readonly fields: readonly [{
            readonly name: "emotionStatus";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/emotion-0000002049029132";
    };
    readonly "com.huawei.emotion.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/emotion.read"];
        readonly fields: readonly [{
            readonly name: "allCount";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "happyCount";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "peaceCount";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "unHappyCount";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/emotion-0000002049029132";
    };
    readonly "com.huawei.heart_rate_variability": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/heartrate.read"];
        readonly fields: readonly [{
            readonly name: "heartRateVariabilityRMSSD";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Millisecond";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-heart-rate-variability-0000002258349489";
    };
    readonly "com.huawei.instantaneous.breathe_rate": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/pulmonary.read"];
        readonly fields: readonly [{
            readonly name: "breatheRate";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Times/minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-breathe-rate-0000002223400302";
    };
    readonly "com.huawei.continuous.breathe_rate.statistics": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/pulmonary.read"];
        readonly fields: readonly [{
            readonly name: "maxBreatheRate";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Times/minute";
        }, {
            readonly name: "minBreatheRate";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Times/minute";
        }, {
            readonly name: "avgBreatheRate";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Times/minute";
        }, {
            readonly name: "minBreathrateBaseline";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Times/minute";
        }, {
            readonly name: "maxBreathrateBaseline";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Times/minute";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-breathe-rate-0000002223400302";
    };
    readonly "com.huawei.jumping_rope.statistics": {
        readonly documentedReadScopes: readonly [];
        readonly fields: readonly [{
            readonly name: "skipNum";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Number";
        }, {
            readonly name: "maxSkippingTimes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "stumblingRope";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "restTime";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Second";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/rope-jumping-0000001178078191";
    };
    readonly "com.huawei.swimming.statistics": {
        readonly documentedReadScopes: readonly [];
        readonly fields: readonly [{
            readonly name: "pullTimes";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Times";
        }, {
            readonly name: "strokeType";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/swimming-0000001184462440";
    };
    readonly "com.huawei.snowboarding.statistics": {
        readonly documentedReadScopes: readonly [];
        readonly fields: readonly [{
            readonly name: "startGpsPointIndex";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Point";
        }, {
            readonly name: "endGpsPointIndex";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Point";
        }, {
            readonly name: "cableStartGpsPointIndex";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Point";
        }, {
            readonly name: "cableEndGpsPointIndex";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Point";
        }, {
            readonly name: "slopeDegree";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Degree";
        }, {
            readonly name: "slopePercent";
            readonly type: "float";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/skiing-0000001184780916";
    };
    readonly "com.huawei.golf_area.statistics": {
        readonly documentedReadScopes: readonly [];
        readonly fields: readonly [{
            readonly name: "hole";
            readonly type: "int";
            readonly required: true;
            readonly unit: "N/A";
        }, {
            readonly name: "par";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Stroke";
        }, {
            readonly name: "swingCount";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Stroke";
        }, {
            readonly name: "handicap";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Stroke";
        }, {
            readonly name: "putter";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Stroke";
        }, {
            readonly name: "penalty";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Stroke";
        }, {
            readonly name: "fairwayHit";
            readonly type: "int";
            readonly required: false;
            readonly unit: "N/A";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/golf-0000001229820575";
    };
    readonly "com.huawei.continuous.ecg_record": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/hearthealth.read"];
        readonly fields: readonly [{
            readonly name: "ecg_type";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "avg_heart_rate";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "ecg_arrhythmia_type";
            readonly type: "long";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "user_symptom";
            readonly type: "long";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "sampling_frequency";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Hz";
        }, {
            readonly name: "ecg_algorithm_version";
            readonly type: "String";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "ecg_data_sources";
            readonly type: "String";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "ecg_data_length";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "package_name";
            readonly type: "String";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/ecg-measurement-record-0000001131831084";
    };
    readonly "com.huawei.health.record.sleep": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/sleep.read"];
        readonly fields: readonly [{
            readonly name: "fall_asleep_time";
            readonly type: "long";
            readonly required: true;
            readonly unit: "Millisecond";
        }, {
            readonly name: "wakeup_time";
            readonly type: "long";
            readonly required: true;
            readonly unit: "Millisecond";
        }, {
            readonly name: "all_sleep_time";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Minute";
        }, {
            readonly name: "light_sleep_time";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Minute";
        }, {
            readonly name: "deep_sleep_time";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Minute";
        }, {
            readonly name: "dream_time";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Minute";
        }, {
            readonly name: "awake_time";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Minute";
        }, {
            readonly name: "wakeup_count";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "deep_sleep_part";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Score";
        }, {
            readonly name: "sleep_score";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Score";
        }, {
            readonly name: "go_bed_time";
            readonly type: "long";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "prepare_sleep_time";
            readonly type: "long";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "off_bed_time";
            readonly type: "long";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "sleep_type";
            readonly type: "int";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-record-0000001177830493";
    };
    readonly "com.huawei.health.record.tachycardia": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/hearthealth.read"];
        readonly fields: readonly [{
            readonly name: "threshold";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "avg_heart_rate";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "max_heart_rate";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "min_heart_rate";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/tachycardia-bradycardia-0000001131990854";
    };
    readonly "com.huawei.health.record.bradycardia": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/hearthealth.read"];
        readonly fields: readonly [{
            readonly name: "threshold";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "avg_heart_rate";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "max_heart_rate";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "min_heart_rate";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/tachycardia-bradycardia-0000001131990854";
    };
    readonly "com.huawei.health.record.menstrual_cycle": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/reproductive.read"];
        readonly fields: readonly [{
            readonly name: "recordDay";
            readonly type: "int";
            readonly required: true;
            readonly unit: "Day";
        }, {
            readonly name: "status";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "subStatus";
            readonly type: "int";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "timeZone";
            readonly type: "string";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "remarks";
            readonly type: "string";
            readonly required: false;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/menstrual-cycle-0000001207140290";
    };
    readonly "com.huawei.health.record.ventilator": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/pulmonary.read"];
        readonly fields: readonly [{
            readonly name: "sysMode";
            readonly type: "int";
            readonly required: true;
            readonly unit: "ENUM";
        }, {
            readonly name: "sysSessionDate";
            readonly type: "long";
            readonly required: true;
            readonly unit: "ms";
        }, {
            readonly name: "eventAhi";
            readonly type: "float";
            readonly required: true;
            readonly unit: "Times per hour";
        }, {
            readonly name: "sysDuration";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Minutes";
        }, {
            readonly name: "lumisTidvolMedian";
            readonly type: "float";
            readonly required: false;
            readonly unit: "ml";
        }, {
            readonly name: "lumisTidvol95";
            readonly type: "float";
            readonly required: false;
            readonly unit: "ml";
        }, {
            readonly name: "lumisTidvolMax";
            readonly type: "float";
            readonly required: false;
            readonly unit: "ml";
        }, {
            readonly name: "clinicalRespRateMedian";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "clinicalRespRate95";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "clinicalRespRateMax";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "lumisIeratioMedian";
            readonly type: "float";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "lumisIeratioQuantile95";
            readonly type: "float";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "lumisIeratioMax";
            readonly type: "float";
            readonly required: false;
            readonly unit: "-";
        }, {
            readonly name: "maskOff";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "hypoventilationIndex";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Times per hour";
        }, {
            readonly name: "obstructiveApneaIndex";
            readonly type: "float";
            readonly required: false;
            readonly unit: "Times per hour";
        }, {
            readonly name: "pressureBelow95";
            readonly type: "float";
            readonly required: false;
            readonly unit: "cmH2O";
        }, {
            readonly name: "hypoventilationEventTimes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "snoringEventTimes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "obstructiveApneaEventTimes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "centerApneaEventTimes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "airflowLimitEventTimes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "massiveLeakEventTimes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "unknowEventTimes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Breath";
        }, {
            readonly name: "allEventTimes";
            readonly type: "int";
            readonly required: false;
            readonly unit: "Breath";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/sleep-breathing-record-0000001399223505";
    };
    readonly "com.huawei.health.record.lowSpo2Alert": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/oxygensaturation.read"];
        readonly fields: readonly [{
            readonly name: "threshold";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "maxSpO2";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }, {
            readonly name: "minSpO2";
            readonly type: "float";
            readonly required: true;
            readonly unit: "-";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/bradycardia-0000001769443353";
    };
    readonly "com.huawei.health.record.dynamic_bp": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bloodpressure.read"];
        readonly fields: readonly [{
            readonly name: "planID";
            readonly type: "string";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "planStartTime";
            readonly type: "Long";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "planEndTime";
            readonly type: "Long";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "planActualTime";
            readonly type: "Long";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "planStatus";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "gasBagType";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "sleepStartTime";
            readonly type: "Long";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "sleepEndTime";
            readonly type: "Long";
            readonly required: false;
            readonly unit: "Millisecond";
        }, {
            readonly name: "validCntAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "cntAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "maxSystolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "maxDiastolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "maxHeartRateAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "midSystolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "midDiastolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "midHeartRateAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "minSystolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "minDiastolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "minHeartRateAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "avgSystolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "avgDiastolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "avgHeartRateAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "stdSystolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "stdDiastolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "stdHeartRateAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "coefSystolicBpAll";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "coefDiastolicBpAll";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "coefHeartRateAll";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "loadSystolicBpAll";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "loadDiastolicBpAll";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "dropSystolicBpAll";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "dropDiastolicBpAll";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "peakSystolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "peakDiastolicBpAll";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "validCntWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "cntWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "maxSystolicBpWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "maxDiastolicBpWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "maxHeartRateWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "midSystolicBpWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "midDiastolicBpWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "midHeartRateWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "minSystolicBpWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "minDiastolicBpWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "minHeartRateWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "avgSystolicBpWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "avgDiastolicBpWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "avgHeartRateWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "stdSystolicBpWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "stdDiastolicBpWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "stdHeartRateWake";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "coefSystolicBpWake";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "coefDiastolicBpWake";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "coefHeartRateWake";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "loadSystolicBpWake";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "loadDiastolicBpWake";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "validCntSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "cntSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "maxSystolicBpSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "maxDiastolicBpSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "maxHeartRateSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "midSystolicBpSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "midDiastolicBpSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "midHeartRateSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "minSystolicBpSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "minDiastolicBpSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "minHeartRateSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "avgSystolicBpSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "avgDiastolicBpSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "avgHeartRateSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "stdSystolicBpSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "stdDiastolicBpSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "stdHeartRateSleep";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "coefSystolicBpSleep";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "coefDiastolicBpSleep";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "coefHeartRateSleep";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "loadSystolicBpSleep";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "loadDiastolicBpSleep";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "validCntWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "cntWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Number";
        }, {
            readonly name: "maxSystolicBpWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "maxDiastolicBpWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "maxHeartRateWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "midSystolicBpWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "midDiastolicBpWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "midHeartRateWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "minSystolicBpWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "minDiastolicBpWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "minHeartRateWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "avgSystolicBpWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "avgDiastolicBpWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "avgHeartRateWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "stdSystolicBpWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "stdDiastolicBpWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "mmHg";
        }, {
            readonly name: "stdHeartRateWakeTwo";
            readonly type: "Integer";
            readonly required: false;
            readonly unit: "Beats per minute (bpm)";
        }, {
            readonly name: "coefSystolicBpWakeTwo";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "coefDiastolicBpWakeTwo";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "coefHeartRateWakeTwo";
            readonly type: "Double";
            readonly required: false;
            readonly unit: "N/A";
        }, {
            readonly name: "extendData";
            readonly type: "String";
            readonly required: false;
            readonly unit: "N/A";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/health-ambulatory-blood-pressure-report-0000001993911536";
    };
    readonly "com.huawei.health.record.hyperthermia": {
        readonly documentedReadScopes: readonly ["https://www.huawei.com/healthkit/bodytemperature.read"];
        readonly fields: readonly [{
            readonly name: "highBodyTemperatureAlarm";
            readonly type: "float";
            readonly required: true;
            readonly unit: "N/A";
        }];
        readonly source: "https://developer.huawei.com/consumer/en/doc/HMSCore-Guides/hyperthermia-0000002047577688";
    };
};
export type HuaweiDataType = keyof typeof huaweiDataTypes;
/** Known native value names for a selected data type; no value slot or unit conversion is invented. */
export type HuaweiFieldName<Type extends HuaweiDataType> = (typeof huaweiDataTypes)[Type]["fields"][number]["name"];
