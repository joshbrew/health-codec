import type { Json } from '../../../cloud/types.js';
export declare const intervalsRoutes: {
    readonly showWorkout: {
        readonly path: "/api/v1/athlete/{id}/workouts/{workoutId}";
        readonly scope: "LIBRARY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly workoutId: {
                readonly location: "path";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: true;
            };
        };
    };
    readonly getRecord: {
        readonly path: "/api/v1/athlete/{id}/wellness/{date}";
        readonly scope: "WELLNESS:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly date: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getWeatherConfig: {
        readonly path: "/api/v1/athlete/{id}/weather-config";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly getAthleteTrainingPlan: {
        readonly path: "/api/v1/athlete/{id}/training-plan";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly getAthleteRoute: {
        readonly path: "/api/v1/athlete/{id}/routes/{route_id}";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly route_id: {
                readonly location: "path";
                readonly type: "integer";
                readonly format: "int64";
                readonly required: true;
            };
            readonly includePath: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
        };
    };
    readonly showEvent: {
        readonly path: "/api/v1/athlete/{id}/events/{eventId}";
        readonly scope: "CALENDAR:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly eventId: {
                readonly location: "path";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: true;
            };
        };
    };
    readonly getCustomItem: {
        readonly path: "/api/v1/athlete/{id}/custom-item/{itemId}";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly itemId: {
                readonly location: "path";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: true;
            };
        };
    };
    readonly getAthlete: {
        readonly path: "/api/v1/athlete/{id}";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly getSettings_1: {
        readonly path: "/api/v1/athlete/{athleteId}/sport-settings/{id}";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly listSettings: {
        readonly path: "/api/v1/athlete/{athleteId}/sport-settings";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly getIntervals: {
        readonly path: "/api/v1/activity/{id}/intervals";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getActivity: {
        readonly path: "/api/v1/activity/{id}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly intervals: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
        };
    };
    readonly listWorkouts: {
        readonly path: "/api/v1/athlete/{id}/workouts";
        readonly scope: "LIBRARY:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly listFolders: {
        readonly path: "/api/v1/athlete/{id}/folders";
        readonly scope: "LIBRARY:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly listCustomItems: {
        readonly path: "/api/v1/athlete/{id}/custom-item";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly listActivities: {
        readonly path: "/api/v1/athlete/{id}/activities";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly oldest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly route_id: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int64";
                readonly required: false;
            };
            readonly limit: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly fields: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
        };
    };
    readonly downloadActivityFile: {
        readonly path: "/api/v1/activity/{id}/file";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "bytes";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly listPaceDistances: {
        readonly path: "/api/v1/pace_distances";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly downloadWorkouts: {
        readonly path: "/api/v1/athlete/{id}/workouts.zip";
        readonly scope: "CALENDAR:READ";
        readonly kind: "bytes";
        readonly parameters: {
            readonly ext: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly oldest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly powerRange: {
                readonly location: "query";
                readonly type: "number";
                readonly format: "double";
                readonly required: false;
            };
            readonly hrRange: {
                readonly location: "query";
                readonly type: "number";
                readonly format: "double";
                readonly required: false;
            };
            readonly paceRange: {
                readonly location: "query";
                readonly type: "number";
                readonly format: "double";
                readonly required: false;
            };
            readonly locale: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly listTags: {
        readonly path: "/api/v1/athlete/{id}/workout-tags";
        readonly scope: "LIBRARY:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly listWellnessRecords: {
        readonly path: "/api/v1/athlete/{id}/wellness{ext}";
        readonly scope: "WELLNESS:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly oldest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly cols: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
            readonly fields: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
        };
    };
    readonly getForecast: {
        readonly path: "/api/v1/athlete/{id}/weather-forecast";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly getSettings: {
        readonly path: "/api/v1/athlete/{id}/settings/{deviceClass}";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly deviceClass: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly checkMerge: {
        readonly path: "/api/v1/athlete/{id}/routes/{route_id}/similarity/{other_id}";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly route_id: {
                readonly location: "path";
                readonly type: "integer";
                readonly format: "int64";
                readonly required: true;
            };
            readonly other_id: {
                readonly location: "path";
                readonly type: "integer";
                readonly format: "int64";
                readonly required: true;
            };
        };
    };
    readonly listAthleteRoutes: {
        readonly path: "/api/v1/athlete/{id}/routes";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly getAthleteProfile: {
        readonly path: "/api/v1/athlete/{id}/profile";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly getPowerHRCurve: {
        readonly path: "/api/v1/athlete/{id}/power-hr-curve";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly start: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly end: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly type: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["Ride", "Run", "Swim", "WeightTraining", "Hike", "Walk", "AlpineSki", "BackcountrySki", "Badminton", "Canoeing", "Crossfit", "EBikeRide", "EMountainBikeRide", "Elliptical", "Golf", "GravelRide", "TrackRide", "Handcycle", "HighIntensityIntervalTraining", "Hockey", "IceSkate", "InlineSkate", "Kayaking", "Kitesurf", "MountainBikeRide", "Cyclocross", "NordicSki", "OpenWaterSwim", "Padel", "Pilates", "Pickleball", "Racquetball", "Rugby", "RockClimbing", "RollerSki", "Rowing", "Sail", "Skateboard", "Snowboard", "Snowshoe", "Soccer", "Squash", "StairStepper", "StandUpPaddling", "Surfing", "TableTennis", "Tennis", "TrailRun", "Transition", "Velomobile", "VirtualRide", "VirtualRow", "VirtualRun", "VirtualSki", "WaterSport", "Wheelchair", "Windsurf", "Workout", "Yoga", "Other"];
                readonly required: false;
            };
            readonly filters: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
        };
    };
    readonly listAthletePowerCurves: {
        readonly path: "/api/v1/athlete/{id}/power-curves{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly curves: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
            readonly type: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["Ride", "Run", "Swim", "WeightTraining", "Hike", "Walk", "AlpineSki", "BackcountrySki", "Badminton", "Canoeing", "Crossfit", "EBikeRide", "EMountainBikeRide", "Elliptical", "Golf", "GravelRide", "TrackRide", "Handcycle", "HighIntensityIntervalTraining", "Hockey", "IceSkate", "InlineSkate", "Kayaking", "Kitesurf", "MountainBikeRide", "Cyclocross", "NordicSki", "OpenWaterSwim", "Padel", "Pilates", "Pickleball", "Racquetball", "Rugby", "RockClimbing", "RollerSki", "Rowing", "Sail", "Skateboard", "Snowboard", "Snowshoe", "Soccer", "Squash", "StairStepper", "StandUpPaddling", "Surfing", "TableTennis", "Tennis", "TrailRun", "Transition", "Velomobile", "VirtualRide", "VirtualRow", "VirtualRun", "VirtualSki", "WaterSport", "Wheelchair", "Windsurf", "Workout", "Yoga", "Other"];
                readonly required: true;
            };
            readonly includeRanks: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
            readonly subMaxEfforts: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly now: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly pmType: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["MS_2P", "MORTON_3P", "FFT_CURVES", "ECP"];
                readonly required: false;
            };
            readonly filters: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly f1: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly f2: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly f3: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
        };
    };
    readonly listAthletePaceCurves: {
        readonly path: "/api/v1/athlete/{id}/pace-curves{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly curves: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
            readonly type: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["Ride", "Run", "Swim", "WeightTraining", "Hike", "Walk", "AlpineSki", "BackcountrySki", "Badminton", "Canoeing", "Crossfit", "EBikeRide", "EMountainBikeRide", "Elliptical", "Golf", "GravelRide", "TrackRide", "Handcycle", "HighIntensityIntervalTraining", "Hockey", "IceSkate", "InlineSkate", "Kayaking", "Kitesurf", "MountainBikeRide", "Cyclocross", "NordicSki", "OpenWaterSwim", "Padel", "Pilates", "Pickleball", "Racquetball", "Rugby", "RockClimbing", "RollerSki", "Rowing", "Sail", "Skateboard", "Snowboard", "Snowshoe", "Soccer", "Squash", "StairStepper", "StandUpPaddling", "Surfing", "TableTennis", "Tennis", "TrailRun", "Transition", "Velomobile", "VirtualRide", "VirtualRow", "VirtualRun", "VirtualSki", "WaterSport", "Wheelchair", "Windsurf", "Workout", "Yoga", "Other"];
                readonly required: false;
            };
            readonly includeRanks: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
            readonly subMaxEfforts: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly now: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly gap: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
            readonly pmType: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["CS"];
                readonly required: false;
            };
            readonly filters: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly f1: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly f2: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly f3: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
        };
    };
    readonly getAthleteMMPModel: {
        readonly path: "/api/v1/athlete/{id}/mmp-model";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly type: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["Ride", "Run", "Swim", "WeightTraining", "Hike", "Walk", "AlpineSki", "BackcountrySki", "Badminton", "Canoeing", "Crossfit", "EBikeRide", "EMountainBikeRide", "Elliptical", "Golf", "GravelRide", "TrackRide", "Handcycle", "HighIntensityIntervalTraining", "Hockey", "IceSkate", "InlineSkate", "Kayaking", "Kitesurf", "MountainBikeRide", "Cyclocross", "NordicSki", "OpenWaterSwim", "Padel", "Pilates", "Pickleball", "Racquetball", "Rugby", "RockClimbing", "RollerSki", "Rowing", "Sail", "Skateboard", "Snowboard", "Snowshoe", "Soccer", "Squash", "StairStepper", "StandUpPaddling", "Surfing", "TableTennis", "Tennis", "TrailRun", "Transition", "Velomobile", "VirtualRide", "VirtualRow", "VirtualRun", "VirtualSki", "WaterSport", "Wheelchair", "Windsurf", "Workout", "Yoga", "Other"];
                readonly required: true;
            };
        };
    };
    readonly listAthleteHRCurves: {
        readonly path: "/api/v1/athlete/{id}/hr-curves{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly curves: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
            readonly type: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["Ride", "Run", "Swim", "WeightTraining", "Hike", "Walk", "AlpineSki", "BackcountrySki", "Badminton", "Canoeing", "Crossfit", "EBikeRide", "EMountainBikeRide", "Elliptical", "Golf", "GravelRide", "TrackRide", "Handcycle", "HighIntensityIntervalTraining", "Hockey", "IceSkate", "InlineSkate", "Kayaking", "Kitesurf", "MountainBikeRide", "Cyclocross", "NordicSki", "OpenWaterSwim", "Padel", "Pilates", "Pickleball", "Racquetball", "Rugby", "RockClimbing", "RollerSki", "Rowing", "Sail", "Skateboard", "Snowboard", "Snowshoe", "Soccer", "Squash", "StairStepper", "StandUpPaddling", "Surfing", "TableTennis", "Tennis", "TrailRun", "Transition", "Velomobile", "VirtualRide", "VirtualRow", "VirtualRun", "VirtualSki", "WaterSport", "Wheelchair", "Windsurf", "Workout", "Yoga", "Other"];
                readonly required: false;
            };
            readonly subMaxEfforts: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly now: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly filters: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly f1: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly f2: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly f3: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
        };
    };
    readonly listGear: {
        readonly path: "/api/v1/athlete/{id}/gear{ext}";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly listFitnessModelEvents: {
        readonly path: "/api/v1/athlete/{id}/fitness-model-events";
        readonly scope: "CALENDAR:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly downloadWorkout_1: {
        readonly path: "/api/v1/athlete/{id}/events/{eventId}/download{ext}";
        readonly scope: "CALENDAR:READ";
        readonly kind: "bytes";
        readonly parameters: {
            readonly eventId: {
                readonly location: "path";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: true;
            };
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly listTags_1: {
        readonly path: "/api/v1/athlete/{id}/event-tags";
        readonly scope: "CALENDAR:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly getAthleteConnections: {
        readonly path: "/api/v1/athlete/{id}/connections";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly getAthleteSummary: {
        readonly path: "/api/v1/athlete/{id}/athlete-summary{ext}";
        readonly scope: "SETTINGS:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly start: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly end: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly tags: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
        };
    };
    readonly listTags_2: {
        readonly path: "/api/v1/athlete/{id}/activity-tags";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {};
    };
    readonly listActivityPowerCurves: {
        readonly path: "/api/v1/athlete/{id}/activity-power-curves{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly oldest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly filters: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly secs: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "integer";
                readonly required: false;
            };
            readonly type: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["Ride", "Run", "Swim", "WeightTraining", "Hike", "Walk", "AlpineSki", "BackcountrySki", "Badminton", "Canoeing", "Crossfit", "EBikeRide", "EMountainBikeRide", "Elliptical", "Golf", "GravelRide", "TrackRide", "Handcycle", "HighIntensityIntervalTraining", "Hockey", "IceSkate", "InlineSkate", "Kayaking", "Kitesurf", "MountainBikeRide", "Cyclocross", "NordicSki", "OpenWaterSwim", "Padel", "Pilates", "Pickleball", "Racquetball", "Rugby", "RockClimbing", "RollerSki", "Rowing", "Sail", "Skateboard", "Snowboard", "Snowshoe", "Soccer", "Squash", "StairStepper", "StandUpPaddling", "Surfing", "TableTennis", "Tennis", "TrailRun", "Transition", "Velomobile", "VirtualRide", "VirtualRow", "VirtualRun", "VirtualSki", "WaterSport", "Wheelchair", "Windsurf", "Workout", "Yoga", "Other"];
                readonly required: false;
            };
            readonly fatigue: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly listActivityPaceCurves: {
        readonly path: "/api/v1/athlete/{id}/activity-pace-curves{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly oldest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly type: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["Ride", "Run", "Swim", "WeightTraining", "Hike", "Walk", "AlpineSki", "BackcountrySki", "Badminton", "Canoeing", "Crossfit", "EBikeRide", "EMountainBikeRide", "Elliptical", "Golf", "GravelRide", "TrackRide", "Handcycle", "HighIntensityIntervalTraining", "Hockey", "IceSkate", "InlineSkate", "Kayaking", "Kitesurf", "MountainBikeRide", "Cyclocross", "NordicSki", "OpenWaterSwim", "Padel", "Pilates", "Pickleball", "Racquetball", "Rugby", "RockClimbing", "RollerSki", "Rowing", "Sail", "Skateboard", "Snowboard", "Snowshoe", "Soccer", "Squash", "StairStepper", "StandUpPaddling", "Surfing", "TableTennis", "Tennis", "TrailRun", "Transition", "Velomobile", "VirtualRide", "VirtualRow", "VirtualRun", "VirtualSki", "WaterSport", "Wheelchair", "Windsurf", "Workout", "Yoga", "Other"];
                readonly required: false;
            };
            readonly filters: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly distances: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "number";
                readonly required: false;
            };
            readonly gap: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
        };
    };
    readonly listActivityHRCurves: {
        readonly path: "/api/v1/athlete/{id}/activity-hr-curves{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly oldest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly filters: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "json";
                readonly required: false;
            };
            readonly secs: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "integer";
                readonly required: false;
            };
            readonly type: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["Ride", "Run", "Swim", "WeightTraining", "Hike", "Walk", "AlpineSki", "BackcountrySki", "Badminton", "Canoeing", "Crossfit", "EBikeRide", "EMountainBikeRide", "Elliptical", "Golf", "GravelRide", "TrackRide", "Handcycle", "HighIntensityIntervalTraining", "Hockey", "IceSkate", "InlineSkate", "Kayaking", "Kitesurf", "MountainBikeRide", "Cyclocross", "NordicSki", "OpenWaterSwim", "Padel", "Pilates", "Pickleball", "Racquetball", "Rugby", "RockClimbing", "RollerSki", "Rowing", "Sail", "Skateboard", "Snowboard", "Snowshoe", "Soccer", "Squash", "StairStepper", "StandUpPaddling", "Surfing", "TableTennis", "Tennis", "TrailRun", "Transition", "Velomobile", "VirtualRide", "VirtualRow", "VirtualRun", "VirtualSki", "WaterSport", "Wheelchair", "Windsurf", "Workout", "Yoga", "Other"];
                readonly required: false;
            };
        };
    };
    readonly searchForActivitiesFull: {
        readonly path: "/api/v1/athlete/{id}/activities/search-full";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly q: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly limit: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
        };
    };
    readonly searchForActivities: {
        readonly path: "/api/v1/athlete/{id}/activities/search";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly q: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly limit: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
        };
    };
    readonly searchForIntervals: {
        readonly path: "/api/v1/athlete/{id}/activities/interval-search";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly minSecs: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: true;
            };
            readonly maxSecs: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: true;
            };
            readonly minIntensity: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: true;
            };
            readonly maxIntensity: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: true;
            };
            readonly type: {
                readonly location: "query";
                readonly type: "string";
                readonly values: readonly ["AUTO", "POWER", "HR", "PACE"];
                readonly required: false;
            };
            readonly minReps: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly maxReps: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly limit: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
        };
    };
    readonly downloadActivitiesAsCSV: {
        readonly path: "/api/v1/athlete/{id}/activities.csv";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "bytes";
        readonly parameters: {};
    };
    readonly listActivitiesAround: {
        readonly path: "/api/v1/athlete/{id}/activities-around";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly activity_id: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly route_id: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int64";
                readonly required: false;
            };
            readonly limit: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
        };
    };
    readonly listPaceDistancesForSport: {
        readonly path: "/api/v1/athlete/{athleteId}/sport-settings/{id}/pace_distances";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly listMatchingActivities: {
        readonly path: "/api/v1/athlete/{athleteId}/sport-settings/{id}/matching-activities";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly oldest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly getActivities: {
        readonly path: "/api/v1/athlete/{athleteId}/activities/{ids}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly ids: {
                readonly location: "path";
                readonly type: "array";
                readonly items: "string";
                readonly required: true;
            };
            readonly intervals: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
        };
    };
    readonly getActivityWeatherSummary: {
        readonly path: "/api/v1/activity/{id}/weather-summary";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly start_index: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly end_index: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly descr_config: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly getTimeAtHR: {
        readonly path: "/api/v1/activity/{id}/time-at-hr";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getActivityStreams: {
        readonly path: "/api/v1/activity/{id}/streams{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly types: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
            readonly includeDefaults: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
        };
    };
    readonly getActivitySegments: {
        readonly path: "/api/v1/activity/{id}/segments";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getPowerVsHR: {
        readonly path: "/api/v1/activity/{id}/power-vs-hr{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly getActivityPowerSpikeModel: {
        readonly path: "/api/v1/activity/{id}/power-spike-model";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getPowerHistogram: {
        readonly path: "/api/v1/activity/{id}/power-histogram";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly bucketSize: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
        };
    };
    readonly getActivityPowerCurve: {
        readonly path: "/api/v1/activity/{id}/power-curve{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly fatigue: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly listActivityPowerCurves_1: {
        readonly path: "/api/v1/activity/{id}/power-curves{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly types: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
            readonly fatigue: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
        };
    };
    readonly getPaceHistogram: {
        readonly path: "/api/v1/activity/{id}/pace-histogram";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getActivityPaceCurve: {
        readonly path: "/api/v1/activity/{id}/pace-curve{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly gap: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly getActivityMap: {
        readonly path: "/api/v1/activity/{id}/map";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly bounds: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "number";
                readonly required: false;
            };
            readonly boundsOnly: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
            readonly weather: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
        };
    };
    readonly getIntervalStats: {
        readonly path: "/api/v1/activity/{id}/interval-stats";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly start_index: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: true;
            };
            readonly end_index: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: true;
            };
        };
    };
    readonly getHRTrainingLoadModel: {
        readonly path: "/api/v1/activity/{id}/hr-load-model";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly getHRHistogram: {
        readonly path: "/api/v1/activity/{id}/hr-histogram";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly bucketSize: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
        };
    };
    readonly getActivityHRCurve: {
        readonly path: "/api/v1/activity/{id}/hr-curve{ext}";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly ext: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
        };
    };
    readonly downloadActivityGpxFile: {
        readonly path: "/api/v1/activity/{id}/gpx-file";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "bytes";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly power: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
            readonly hr: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
        };
    };
    readonly getGapHistogram: {
        readonly path: "/api/v1/activity/{id}/gap-histogram";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
        };
    };
    readonly downloadActivityFitFile: {
        readonly path: "/api/v1/activity/{id}/fit-file";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "bytes";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly power: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
            readonly hr: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
        };
    };
    readonly findBestEfforts: {
        readonly path: "/api/v1/activity/{id}/best-efforts";
        readonly scope: "ACTIVITY:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly id: {
                readonly location: "path";
                readonly type: "string";
                readonly required: true;
            };
            readonly stream: {
                readonly location: "query";
                readonly type: "string";
                readonly required: true;
            };
            readonly duration: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly distance: {
                readonly location: "query";
                readonly type: "number";
                readonly format: "float";
                readonly required: false;
            };
            readonly count: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly minValue: {
                readonly location: "query";
                readonly type: "number";
                readonly format: "float";
                readonly required: false;
            };
            readonly excludeIntervals: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
            readonly startIndex: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly endIndex: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
        };
    };
    readonly listEvents: {
        readonly path: "/api/v1/athlete/{id}/events{format}";
        readonly scope: "CALENDAR:READ";
        readonly kind: "json";
        readonly parameters: {
            readonly format: {
                readonly location: "path";
                readonly type: "string";
                readonly required: false;
            };
            readonly oldest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly newest: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly category: {
                readonly location: "query";
                readonly type: "array";
                readonly items: "string";
                readonly required: false;
            };
            readonly limit: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly calendar_id: {
                readonly location: "query";
                readonly type: "integer";
                readonly format: "int32";
                readonly required: false;
            };
            readonly ext: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly powerRange: {
                readonly location: "query";
                readonly type: "number";
                readonly format: "double";
                readonly required: false;
            };
            readonly hrRange: {
                readonly location: "query";
                readonly type: "number";
                readonly format: "double";
                readonly required: false;
            };
            readonly paceRange: {
                readonly location: "query";
                readonly type: "number";
                readonly format: "double";
                readonly required: false;
            };
            readonly locale: {
                readonly location: "query";
                readonly type: "string";
                readonly required: false;
            };
            readonly resolve: {
                readonly location: "query";
                readonly type: "boolean";
                readonly required: false;
            };
        };
    };
};
export interface IntervalsParameters {
    readonly showWorkout: {
        readonly "workoutId": number;
    };
    readonly getRecord: {
        readonly "date": string;
    };
    readonly getWeatherConfig: {};
    readonly getAthleteTrainingPlan: {};
    readonly getAthleteRoute: {
        readonly "route_id": string | number;
        readonly "includePath"?: boolean;
    };
    readonly showEvent: {
        readonly "eventId": number;
    };
    readonly getCustomItem: {
        readonly "itemId": number;
    };
    readonly getAthlete: {};
    readonly getSettings_1: {
        readonly "id": string;
    };
    readonly listSettings: {};
    readonly getIntervals: {
        readonly "id": string;
    };
    readonly getActivity: {
        readonly "id": string;
        readonly "intervals"?: boolean;
    };
    readonly listWorkouts: {};
    readonly listFolders: {};
    readonly listCustomItems: {};
    readonly listActivities: {
        readonly "oldest": string;
        readonly "newest"?: string;
        readonly "route_id"?: string | number;
        readonly "limit"?: number;
        readonly "fields"?: readonly (string)[];
    };
    readonly downloadActivityFile: {
        readonly "id": string;
    };
    readonly listPaceDistances: {};
    readonly downloadWorkouts: {
        readonly "ext": string;
        readonly "oldest": string;
        readonly "newest": string;
        readonly "powerRange"?: number;
        readonly "hrRange"?: number;
        readonly "paceRange"?: number;
        readonly "locale"?: string;
    };
    readonly listTags: {};
    readonly listWellnessRecords: {
        readonly "oldest"?: string;
        readonly "newest"?: string;
        readonly "cols"?: readonly (string)[];
        readonly "fields"?: readonly (string)[];
    };
    readonly getForecast: {};
    readonly getSettings: {
        readonly "deviceClass": string;
    };
    readonly checkMerge: {
        readonly "route_id": string | number;
        readonly "other_id": string | number;
    };
    readonly listAthleteRoutes: {};
    readonly getAthleteProfile: {};
    readonly getPowerHRCurve: {
        readonly "start": string;
        readonly "end": string;
        readonly "type"?: "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other";
        readonly "filters"?: readonly Json[];
    };
    readonly listAthletePowerCurves: {
        readonly "newest"?: string;
        readonly "curves"?: readonly (string)[];
        readonly "type": "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other";
        readonly "includeRanks"?: boolean;
        readonly "subMaxEfforts"?: number;
        readonly "now"?: string;
        readonly "pmType"?: "MS_2P" | "MORTON_3P" | "FFT_CURVES" | "ECP";
        readonly "filters"?: readonly Json[];
        readonly "f1"?: readonly Json[];
        readonly "f2"?: readonly Json[];
        readonly "f3"?: readonly Json[];
    };
    readonly listAthletePaceCurves: {
        readonly "newest"?: string;
        readonly "curves"?: readonly (string)[];
        readonly "type"?: "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other";
        readonly "includeRanks"?: boolean;
        readonly "subMaxEfforts"?: number;
        readonly "now"?: string;
        readonly "gap"?: boolean;
        readonly "pmType"?: "CS";
        readonly "filters"?: readonly Json[];
        readonly "f1"?: readonly Json[];
        readonly "f2"?: readonly Json[];
        readonly "f3"?: readonly Json[];
    };
    readonly getAthleteMMPModel: {
        readonly "type": "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other";
    };
    readonly listAthleteHRCurves: {
        readonly "newest"?: string;
        readonly "curves"?: readonly (string)[];
        readonly "type"?: "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other";
        readonly "subMaxEfforts"?: number;
        readonly "now"?: string;
        readonly "filters"?: readonly Json[];
        readonly "f1"?: readonly Json[];
        readonly "f2"?: readonly Json[];
        readonly "f3"?: readonly Json[];
    };
    readonly listGear: {};
    readonly listFitnessModelEvents: {};
    readonly downloadWorkout_1: {
        readonly "eventId": number;
    };
    readonly listTags_1: {};
    readonly getAthleteConnections: {};
    readonly getAthleteSummary: {
        readonly "start"?: string;
        readonly "end"?: string;
        readonly "tags"?: readonly (string)[];
    };
    readonly listTags_2: {};
    readonly listActivityPowerCurves: {
        readonly "oldest": string;
        readonly "newest": string;
        readonly "filters"?: readonly Json[];
        readonly "secs"?: readonly (number)[];
        readonly "type"?: "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other";
        readonly "fatigue"?: string;
    };
    readonly listActivityPaceCurves: {
        readonly "oldest": string;
        readonly "newest": string;
        readonly "type"?: "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other";
        readonly "filters"?: readonly Json[];
        readonly "distances"?: readonly (number)[];
        readonly "gap"?: boolean;
    };
    readonly listActivityHRCurves: {
        readonly "oldest": string;
        readonly "newest": string;
        readonly "filters"?: readonly Json[];
        readonly "secs"?: readonly (number)[];
        readonly "type"?: "Ride" | "Run" | "Swim" | "WeightTraining" | "Hike" | "Walk" | "AlpineSki" | "BackcountrySki" | "Badminton" | "Canoeing" | "Crossfit" | "EBikeRide" | "EMountainBikeRide" | "Elliptical" | "Golf" | "GravelRide" | "TrackRide" | "Handcycle" | "HighIntensityIntervalTraining" | "Hockey" | "IceSkate" | "InlineSkate" | "Kayaking" | "Kitesurf" | "MountainBikeRide" | "Cyclocross" | "NordicSki" | "OpenWaterSwim" | "Padel" | "Pilates" | "Pickleball" | "Racquetball" | "Rugby" | "RockClimbing" | "RollerSki" | "Rowing" | "Sail" | "Skateboard" | "Snowboard" | "Snowshoe" | "Soccer" | "Squash" | "StairStepper" | "StandUpPaddling" | "Surfing" | "TableTennis" | "Tennis" | "TrailRun" | "Transition" | "Velomobile" | "VirtualRide" | "VirtualRow" | "VirtualRun" | "VirtualSki" | "WaterSport" | "Wheelchair" | "Windsurf" | "Workout" | "Yoga" | "Other";
    };
    readonly searchForActivitiesFull: {
        readonly "q": string;
        readonly "limit"?: number;
    };
    readonly searchForActivities: {
        readonly "q": string;
        readonly "limit"?: number;
    };
    readonly searchForIntervals: {
        readonly "minSecs": number;
        readonly "maxSecs": number;
        readonly "minIntensity": number;
        readonly "maxIntensity": number;
        readonly "type"?: "AUTO" | "POWER" | "HR" | "PACE";
        readonly "minReps"?: number;
        readonly "maxReps"?: number;
        readonly "limit"?: number;
    };
    readonly downloadActivitiesAsCSV: {};
    readonly listActivitiesAround: {
        readonly "activity_id": string;
        readonly "route_id"?: string | number;
        readonly "limit"?: number;
    };
    readonly listPaceDistancesForSport: {
        readonly "id": string;
    };
    readonly listMatchingActivities: {
        readonly "id": string;
        readonly "oldest"?: string;
        readonly "newest"?: string;
    };
    readonly getActivities: {
        readonly "ids": readonly (string)[];
        readonly "intervals"?: boolean;
    };
    readonly getActivityWeatherSummary: {
        readonly "id": string;
        readonly "start_index"?: number;
        readonly "end_index"?: number;
        readonly "descr_config"?: string;
    };
    readonly getTimeAtHR: {
        readonly "id": string;
    };
    readonly getActivityStreams: {
        readonly "id": string;
        readonly "types"?: readonly (string)[];
        readonly "includeDefaults"?: boolean;
    };
    readonly getActivitySegments: {
        readonly "id": string;
    };
    readonly getPowerVsHR: {
        readonly "id": string;
    };
    readonly getActivityPowerSpikeModel: {
        readonly "id": string;
    };
    readonly getPowerHistogram: {
        readonly "id": string;
        readonly "bucketSize"?: number;
    };
    readonly getActivityPowerCurve: {
        readonly "id": string;
        readonly "fatigue"?: string;
    };
    readonly listActivityPowerCurves_1: {
        readonly "id": string;
        readonly "types"?: readonly (string)[];
        readonly "fatigue"?: readonly (string)[];
    };
    readonly getPaceHistogram: {
        readonly "id": string;
    };
    readonly getActivityPaceCurve: {
        readonly "id": string;
        readonly "gap"?: boolean;
    };
    readonly getActivityMap: {
        readonly "id": string;
        readonly "bounds"?: readonly (number)[];
        readonly "boundsOnly"?: boolean;
        readonly "weather"?: boolean;
    };
    readonly getIntervalStats: {
        readonly "id": string;
        readonly "start_index": number;
        readonly "end_index": number;
    };
    readonly getHRTrainingLoadModel: {
        readonly "id": string;
    };
    readonly getHRHistogram: {
        readonly "id": string;
        readonly "bucketSize"?: number;
    };
    readonly getActivityHRCurve: {
        readonly "id": string;
    };
    readonly downloadActivityGpxFile: {
        readonly "id": string;
        readonly "power"?: boolean;
        readonly "hr"?: boolean;
    };
    readonly getGapHistogram: {
        readonly "id": string;
    };
    readonly downloadActivityFitFile: {
        readonly "id": string;
        readonly "power"?: boolean;
        readonly "hr"?: boolean;
    };
    readonly findBestEfforts: {
        readonly "id": string;
        readonly "stream": string;
        readonly "duration"?: number;
        readonly "distance"?: number;
        readonly "count"?: number;
        readonly "minValue"?: number;
        readonly "excludeIntervals"?: boolean;
        readonly "startIndex"?: number;
        readonly "endIndex"?: number;
    };
    readonly listEvents: {
        readonly "oldest"?: string;
        readonly "newest"?: string;
        readonly "category"?: readonly (string)[];
        readonly "limit"?: number;
        readonly "calendar_id"?: number;
        readonly "ext"?: string;
        readonly "powerRange"?: number;
        readonly "hrRange"?: number;
        readonly "paceRange"?: number;
        readonly "locale"?: string;
        readonly "resolve"?: boolean;
    };
}
export type IntervalsOperation = keyof IntervalsParameters;
