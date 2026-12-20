// Independent fixed read-route/parameter facts audited against the official schema on 2026-10-21.
// Independent fixed read-route/parameter facts audited against the official schema on 2026-10-21.
import type { Json } from '../../../cloud/types.js';
function freeze<T>(value:T):T{if(value&&typeof value==='object'){for(const child of Object.values(value))freeze(child);Object.freeze(value);}return value;}
export const intervalsRoutes=freeze({
  "showWorkout": {
    "path": "/api/v1/athlete/{id}/workouts/{workoutId}",
    "scope": "LIBRARY:READ",
    "kind": "json",
    "parameters": {
      "workoutId": {
        "location": "path",
        "type": "integer",
        "format": "int32",
        "required": true
      }
    }
  },
  "getRecord": {
    "path": "/api/v1/athlete/{id}/wellness/{date}",
    "scope": "WELLNESS:READ",
    "kind": "json",
    "parameters": {
      "date": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "getWeatherConfig": {
    "path": "/api/v1/athlete/{id}/weather-config",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {}
  },
  "getAthleteTrainingPlan": {
    "path": "/api/v1/athlete/{id}/training-plan",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {}
  },
  "getAthleteRoute": {
    "path": "/api/v1/athlete/{id}/routes/{route_id}",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {
      "route_id": {
        "location": "path",
        "type": "integer",
        "format": "int64",
        "required": true
      },
      "includePath": {
        "location": "query",
        "type": "boolean",
        "required": false
      }
    }
  },
  "showEvent": {
    "path": "/api/v1/athlete/{id}/events/{eventId}",
    "scope": "CALENDAR:READ",
    "kind": "json",
    "parameters": {
      "eventId": {
        "location": "path",
        "type": "integer",
        "format": "int32",
        "required": true
      }
    }
  },
  "getCustomItem": {
    "path": "/api/v1/athlete/{id}/custom-item/{itemId}",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {
      "itemId": {
        "location": "path",
        "type": "integer",
        "format": "int32",
        "required": true
      }
    }
  },
  "getAthlete": {
    "path": "/api/v1/athlete/{id}",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {}
  },
  "getSettings_1": {
    "path": "/api/v1/athlete/{athleteId}/sport-settings/{id}",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "listSettings": {
    "path": "/api/v1/athlete/{athleteId}/sport-settings",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {}
  },
  "getIntervals": {
    "path": "/api/v1/activity/{id}/intervals",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "getActivity": {
    "path": "/api/v1/activity/{id}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "intervals": {
        "location": "query",
        "type": "boolean",
        "required": false
      }
    }
  },
  "listWorkouts": {
    "path": "/api/v1/athlete/{id}/workouts",
    "scope": "LIBRARY:READ",
    "kind": "json",
    "parameters": {}
  },
  "listFolders": {
    "path": "/api/v1/athlete/{id}/folders",
    "scope": "LIBRARY:READ",
    "kind": "json",
    "parameters": {}
  },
  "listCustomItems": {
    "path": "/api/v1/athlete/{id}/custom-item",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {}
  },
  "listActivities": {
    "path": "/api/v1/athlete/{id}/activities",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "oldest": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "route_id": {
        "location": "query",
        "type": "integer",
        "format": "int64",
        "required": false
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "fields": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      }
    }
  },
  "downloadActivityFile": {
    "path": "/api/v1/activity/{id}/file",
    "scope": "ACTIVITY:READ",
    "kind": "bytes",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "listPaceDistances": {
    "path": "/api/v1/pace_distances",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {}
  },
  "downloadWorkouts": {
    "path": "/api/v1/athlete/{id}/workouts.zip",
    "scope": "CALENDAR:READ",
    "kind": "bytes",
    "parameters": {
      "ext": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "oldest": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "powerRange": {
        "location": "query",
        "type": "number",
        "format": "double",
        "required": false
      },
      "hrRange": {
        "location": "query",
        "type": "number",
        "format": "double",
        "required": false
      },
      "paceRange": {
        "location": "query",
        "type": "number",
        "format": "double",
        "required": false
      },
      "locale": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "listTags": {
    "path": "/api/v1/athlete/{id}/workout-tags",
    "scope": "LIBRARY:READ",
    "kind": "json",
    "parameters": {}
  },
  "listWellnessRecords": {
    "path": "/api/v1/athlete/{id}/wellness{ext}",
    "scope": "WELLNESS:READ",
    "kind": "json",
    "parameters": {
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "oldest": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "cols": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      },
      "fields": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      }
    }
  },
  "getForecast": {
    "path": "/api/v1/athlete/{id}/weather-forecast",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {}
  },
  "getSettings": {
    "path": "/api/v1/athlete/{id}/settings/{deviceClass}",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {
      "deviceClass": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "checkMerge": {
    "path": "/api/v1/athlete/{id}/routes/{route_id}/similarity/{other_id}",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {
      "route_id": {
        "location": "path",
        "type": "integer",
        "format": "int64",
        "required": true
      },
      "other_id": {
        "location": "path",
        "type": "integer",
        "format": "int64",
        "required": true
      }
    }
  },
  "listAthleteRoutes": {
    "path": "/api/v1/athlete/{id}/routes",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {}
  },
  "getAthleteProfile": {
    "path": "/api/v1/athlete/{id}/profile",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {}
  },
  "getPowerHRCurve": {
    "path": "/api/v1/athlete/{id}/power-hr-curve",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "start": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "end": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "type": {
        "location": "query",
        "type": "string",
        "values": [
          "Ride",
          "Run",
          "Swim",
          "WeightTraining",
          "Hike",
          "Walk",
          "AlpineSki",
          "BackcountrySki",
          "Badminton",
          "Canoeing",
          "Crossfit",
          "EBikeRide",
          "EMountainBikeRide",
          "Elliptical",
          "Golf",
          "GravelRide",
          "TrackRide",
          "Handcycle",
          "HighIntensityIntervalTraining",
          "Hockey",
          "IceSkate",
          "InlineSkate",
          "Kayaking",
          "Kitesurf",
          "MountainBikeRide",
          "Cyclocross",
          "NordicSki",
          "OpenWaterSwim",
          "Padel",
          "Pilates",
          "Pickleball",
          "Racquetball",
          "Rugby",
          "RockClimbing",
          "RollerSki",
          "Rowing",
          "Sail",
          "Skateboard",
          "Snowboard",
          "Snowshoe",
          "Soccer",
          "Squash",
          "StairStepper",
          "StandUpPaddling",
          "Surfing",
          "TableTennis",
          "Tennis",
          "TrailRun",
          "Transition",
          "Velomobile",
          "VirtualRide",
          "VirtualRow",
          "VirtualRun",
          "VirtualSki",
          "WaterSport",
          "Wheelchair",
          "Windsurf",
          "Workout",
          "Yoga",
          "Other"
        ],
        "required": false
      },
      "filters": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      }
    }
  },
  "listAthletePowerCurves": {
    "path": "/api/v1/athlete/{id}/power-curves{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "curves": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      },
      "type": {
        "location": "query",
        "type": "string",
        "values": [
          "Ride",
          "Run",
          "Swim",
          "WeightTraining",
          "Hike",
          "Walk",
          "AlpineSki",
          "BackcountrySki",
          "Badminton",
          "Canoeing",
          "Crossfit",
          "EBikeRide",
          "EMountainBikeRide",
          "Elliptical",
          "Golf",
          "GravelRide",
          "TrackRide",
          "Handcycle",
          "HighIntensityIntervalTraining",
          "Hockey",
          "IceSkate",
          "InlineSkate",
          "Kayaking",
          "Kitesurf",
          "MountainBikeRide",
          "Cyclocross",
          "NordicSki",
          "OpenWaterSwim",
          "Padel",
          "Pilates",
          "Pickleball",
          "Racquetball",
          "Rugby",
          "RockClimbing",
          "RollerSki",
          "Rowing",
          "Sail",
          "Skateboard",
          "Snowboard",
          "Snowshoe",
          "Soccer",
          "Squash",
          "StairStepper",
          "StandUpPaddling",
          "Surfing",
          "TableTennis",
          "Tennis",
          "TrailRun",
          "Transition",
          "Velomobile",
          "VirtualRide",
          "VirtualRow",
          "VirtualRun",
          "VirtualSki",
          "WaterSport",
          "Wheelchair",
          "Windsurf",
          "Workout",
          "Yoga",
          "Other"
        ],
        "required": true
      },
      "includeRanks": {
        "location": "query",
        "type": "boolean",
        "required": false
      },
      "subMaxEfforts": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "now": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "pmType": {
        "location": "query",
        "type": "string",
        "values": [
          "MS_2P",
          "MORTON_3P",
          "FFT_CURVES",
          "ECP"
        ],
        "required": false
      },
      "filters": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "f1": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "f2": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "f3": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      }
    }
  },
  "listAthletePaceCurves": {
    "path": "/api/v1/athlete/{id}/pace-curves{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "curves": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      },
      "type": {
        "location": "query",
        "type": "string",
        "values": [
          "Ride",
          "Run",
          "Swim",
          "WeightTraining",
          "Hike",
          "Walk",
          "AlpineSki",
          "BackcountrySki",
          "Badminton",
          "Canoeing",
          "Crossfit",
          "EBikeRide",
          "EMountainBikeRide",
          "Elliptical",
          "Golf",
          "GravelRide",
          "TrackRide",
          "Handcycle",
          "HighIntensityIntervalTraining",
          "Hockey",
          "IceSkate",
          "InlineSkate",
          "Kayaking",
          "Kitesurf",
          "MountainBikeRide",
          "Cyclocross",
          "NordicSki",
          "OpenWaterSwim",
          "Padel",
          "Pilates",
          "Pickleball",
          "Racquetball",
          "Rugby",
          "RockClimbing",
          "RollerSki",
          "Rowing",
          "Sail",
          "Skateboard",
          "Snowboard",
          "Snowshoe",
          "Soccer",
          "Squash",
          "StairStepper",
          "StandUpPaddling",
          "Surfing",
          "TableTennis",
          "Tennis",
          "TrailRun",
          "Transition",
          "Velomobile",
          "VirtualRide",
          "VirtualRow",
          "VirtualRun",
          "VirtualSki",
          "WaterSport",
          "Wheelchair",
          "Windsurf",
          "Workout",
          "Yoga",
          "Other"
        ],
        "required": false
      },
      "includeRanks": {
        "location": "query",
        "type": "boolean",
        "required": false
      },
      "subMaxEfforts": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "now": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "gap": {
        "location": "query",
        "type": "boolean",
        "required": false
      },
      "pmType": {
        "location": "query",
        "type": "string",
        "values": [
          "CS"
        ],
        "required": false
      },
      "filters": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "f1": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "f2": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "f3": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      }
    }
  },
  "getAthleteMMPModel": {
    "path": "/api/v1/athlete/{id}/mmp-model",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {
      "type": {
        "location": "query",
        "type": "string",
        "values": [
          "Ride",
          "Run",
          "Swim",
          "WeightTraining",
          "Hike",
          "Walk",
          "AlpineSki",
          "BackcountrySki",
          "Badminton",
          "Canoeing",
          "Crossfit",
          "EBikeRide",
          "EMountainBikeRide",
          "Elliptical",
          "Golf",
          "GravelRide",
          "TrackRide",
          "Handcycle",
          "HighIntensityIntervalTraining",
          "Hockey",
          "IceSkate",
          "InlineSkate",
          "Kayaking",
          "Kitesurf",
          "MountainBikeRide",
          "Cyclocross",
          "NordicSki",
          "OpenWaterSwim",
          "Padel",
          "Pilates",
          "Pickleball",
          "Racquetball",
          "Rugby",
          "RockClimbing",
          "RollerSki",
          "Rowing",
          "Sail",
          "Skateboard",
          "Snowboard",
          "Snowshoe",
          "Soccer",
          "Squash",
          "StairStepper",
          "StandUpPaddling",
          "Surfing",
          "TableTennis",
          "Tennis",
          "TrailRun",
          "Transition",
          "Velomobile",
          "VirtualRide",
          "VirtualRow",
          "VirtualRun",
          "VirtualSki",
          "WaterSport",
          "Wheelchair",
          "Windsurf",
          "Workout",
          "Yoga",
          "Other"
        ],
        "required": true
      }
    }
  },
  "listAthleteHRCurves": {
    "path": "/api/v1/athlete/{id}/hr-curves{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "curves": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      },
      "type": {
        "location": "query",
        "type": "string",
        "values": [
          "Ride",
          "Run",
          "Swim",
          "WeightTraining",
          "Hike",
          "Walk",
          "AlpineSki",
          "BackcountrySki",
          "Badminton",
          "Canoeing",
          "Crossfit",
          "EBikeRide",
          "EMountainBikeRide",
          "Elliptical",
          "Golf",
          "GravelRide",
          "TrackRide",
          "Handcycle",
          "HighIntensityIntervalTraining",
          "Hockey",
          "IceSkate",
          "InlineSkate",
          "Kayaking",
          "Kitesurf",
          "MountainBikeRide",
          "Cyclocross",
          "NordicSki",
          "OpenWaterSwim",
          "Padel",
          "Pilates",
          "Pickleball",
          "Racquetball",
          "Rugby",
          "RockClimbing",
          "RollerSki",
          "Rowing",
          "Sail",
          "Skateboard",
          "Snowboard",
          "Snowshoe",
          "Soccer",
          "Squash",
          "StairStepper",
          "StandUpPaddling",
          "Surfing",
          "TableTennis",
          "Tennis",
          "TrailRun",
          "Transition",
          "Velomobile",
          "VirtualRide",
          "VirtualRow",
          "VirtualRun",
          "VirtualSki",
          "WaterSport",
          "Wheelchair",
          "Windsurf",
          "Workout",
          "Yoga",
          "Other"
        ],
        "required": false
      },
      "subMaxEfforts": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "now": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "filters": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "f1": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "f2": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "f3": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      }
    }
  },
  "listGear": {
    "path": "/api/v1/athlete/{id}/gear{ext}",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      }
    }
  },
  "listFitnessModelEvents": {
    "path": "/api/v1/athlete/{id}/fitness-model-events",
    "scope": "CALENDAR:READ",
    "kind": "json",
    "parameters": {}
  },
  "downloadWorkout_1": {
    "path": "/api/v1/athlete/{id}/events/{eventId}/download{ext}",
    "scope": "CALENDAR:READ",
    "kind": "bytes",
    "parameters": {
      "eventId": {
        "location": "path",
        "type": "integer",
        "format": "int32",
        "required": true
      },
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      }
    }
  },
  "listTags_1": {
    "path": "/api/v1/athlete/{id}/event-tags",
    "scope": "CALENDAR:READ",
    "kind": "json",
    "parameters": {}
  },
  "getAthleteConnections": {
    "path": "/api/v1/athlete/{id}/connections",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {}
  },
  "getAthleteSummary": {
    "path": "/api/v1/athlete/{id}/athlete-summary{ext}",
    "scope": "SETTINGS:READ",
    "kind": "json",
    "parameters": {
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "start": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "end": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "tags": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      }
    }
  },
  "listTags_2": {
    "path": "/api/v1/athlete/{id}/activity-tags",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {}
  },
  "listActivityPowerCurves": {
    "path": "/api/v1/athlete/{id}/activity-power-curves{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "oldest": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "filters": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "secs": {
        "location": "query",
        "type": "array",
        "items": "integer",
        "required": false
      },
      "type": {
        "location": "query",
        "type": "string",
        "values": [
          "Ride",
          "Run",
          "Swim",
          "WeightTraining",
          "Hike",
          "Walk",
          "AlpineSki",
          "BackcountrySki",
          "Badminton",
          "Canoeing",
          "Crossfit",
          "EBikeRide",
          "EMountainBikeRide",
          "Elliptical",
          "Golf",
          "GravelRide",
          "TrackRide",
          "Handcycle",
          "HighIntensityIntervalTraining",
          "Hockey",
          "IceSkate",
          "InlineSkate",
          "Kayaking",
          "Kitesurf",
          "MountainBikeRide",
          "Cyclocross",
          "NordicSki",
          "OpenWaterSwim",
          "Padel",
          "Pilates",
          "Pickleball",
          "Racquetball",
          "Rugby",
          "RockClimbing",
          "RollerSki",
          "Rowing",
          "Sail",
          "Skateboard",
          "Snowboard",
          "Snowshoe",
          "Soccer",
          "Squash",
          "StairStepper",
          "StandUpPaddling",
          "Surfing",
          "TableTennis",
          "Tennis",
          "TrailRun",
          "Transition",
          "Velomobile",
          "VirtualRide",
          "VirtualRow",
          "VirtualRun",
          "VirtualSki",
          "WaterSport",
          "Wheelchair",
          "Windsurf",
          "Workout",
          "Yoga",
          "Other"
        ],
        "required": false
      },
      "fatigue": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "listActivityPaceCurves": {
    "path": "/api/v1/athlete/{id}/activity-pace-curves{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "oldest": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "type": {
        "location": "query",
        "type": "string",
        "values": [
          "Ride",
          "Run",
          "Swim",
          "WeightTraining",
          "Hike",
          "Walk",
          "AlpineSki",
          "BackcountrySki",
          "Badminton",
          "Canoeing",
          "Crossfit",
          "EBikeRide",
          "EMountainBikeRide",
          "Elliptical",
          "Golf",
          "GravelRide",
          "TrackRide",
          "Handcycle",
          "HighIntensityIntervalTraining",
          "Hockey",
          "IceSkate",
          "InlineSkate",
          "Kayaking",
          "Kitesurf",
          "MountainBikeRide",
          "Cyclocross",
          "NordicSki",
          "OpenWaterSwim",
          "Padel",
          "Pilates",
          "Pickleball",
          "Racquetball",
          "Rugby",
          "RockClimbing",
          "RollerSki",
          "Rowing",
          "Sail",
          "Skateboard",
          "Snowboard",
          "Snowshoe",
          "Soccer",
          "Squash",
          "StairStepper",
          "StandUpPaddling",
          "Surfing",
          "TableTennis",
          "Tennis",
          "TrailRun",
          "Transition",
          "Velomobile",
          "VirtualRide",
          "VirtualRow",
          "VirtualRun",
          "VirtualSki",
          "WaterSport",
          "Wheelchair",
          "Windsurf",
          "Workout",
          "Yoga",
          "Other"
        ],
        "required": false
      },
      "filters": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "distances": {
        "location": "query",
        "type": "array",
        "items": "number",
        "required": false
      },
      "gap": {
        "location": "query",
        "type": "boolean",
        "required": false
      }
    }
  },
  "listActivityHRCurves": {
    "path": "/api/v1/athlete/{id}/activity-hr-curves{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "oldest": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "filters": {
        "location": "query",
        "type": "array",
        "items": "json",
        "required": false
      },
      "secs": {
        "location": "query",
        "type": "array",
        "items": "integer",
        "required": false
      },
      "type": {
        "location": "query",
        "type": "string",
        "values": [
          "Ride",
          "Run",
          "Swim",
          "WeightTraining",
          "Hike",
          "Walk",
          "AlpineSki",
          "BackcountrySki",
          "Badminton",
          "Canoeing",
          "Crossfit",
          "EBikeRide",
          "EMountainBikeRide",
          "Elliptical",
          "Golf",
          "GravelRide",
          "TrackRide",
          "Handcycle",
          "HighIntensityIntervalTraining",
          "Hockey",
          "IceSkate",
          "InlineSkate",
          "Kayaking",
          "Kitesurf",
          "MountainBikeRide",
          "Cyclocross",
          "NordicSki",
          "OpenWaterSwim",
          "Padel",
          "Pilates",
          "Pickleball",
          "Racquetball",
          "Rugby",
          "RockClimbing",
          "RollerSki",
          "Rowing",
          "Sail",
          "Skateboard",
          "Snowboard",
          "Snowshoe",
          "Soccer",
          "Squash",
          "StairStepper",
          "StandUpPaddling",
          "Surfing",
          "TableTennis",
          "Tennis",
          "TrailRun",
          "Transition",
          "Velomobile",
          "VirtualRide",
          "VirtualRow",
          "VirtualRun",
          "VirtualSki",
          "WaterSport",
          "Wheelchair",
          "Windsurf",
          "Workout",
          "Yoga",
          "Other"
        ],
        "required": false
      }
    }
  },
  "searchForActivitiesFull": {
    "path": "/api/v1/athlete/{id}/activities/search-full",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "q": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      }
    }
  },
  "searchForActivities": {
    "path": "/api/v1/athlete/{id}/activities/search",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "q": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      }
    }
  },
  "searchForIntervals": {
    "path": "/api/v1/athlete/{id}/activities/interval-search",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "minSecs": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": true
      },
      "maxSecs": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": true
      },
      "minIntensity": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": true
      },
      "maxIntensity": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": true
      },
      "type": {
        "location": "query",
        "type": "string",
        "values": [
          "AUTO",
          "POWER",
          "HR",
          "PACE"
        ],
        "required": false
      },
      "minReps": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "maxReps": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      }
    }
  },
  "downloadActivitiesAsCSV": {
    "path": "/api/v1/athlete/{id}/activities.csv",
    "scope": "ACTIVITY:READ",
    "kind": "bytes",
    "parameters": {}
  },
  "listActivitiesAround": {
    "path": "/api/v1/athlete/{id}/activities-around",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "activity_id": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "route_id": {
        "location": "query",
        "type": "integer",
        "format": "int64",
        "required": false
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      }
    }
  },
  "listPaceDistancesForSport": {
    "path": "/api/v1/athlete/{athleteId}/sport-settings/{id}/pace_distances",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "listMatchingActivities": {
    "path": "/api/v1/athlete/{athleteId}/sport-settings/{id}/matching-activities",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "oldest": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getActivities": {
    "path": "/api/v1/athlete/{athleteId}/activities/{ids}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "ids": {
        "location": "path",
        "type": "array",
        "items": "string",
        "required": true
      },
      "intervals": {
        "location": "query",
        "type": "boolean",
        "required": false
      }
    }
  },
  "getActivityWeatherSummary": {
    "path": "/api/v1/activity/{id}/weather-summary",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "start_index": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "end_index": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "descr_config": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getTimeAtHR": {
    "path": "/api/v1/activity/{id}/time-at-hr",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "getActivityStreams": {
    "path": "/api/v1/activity/{id}/streams{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "types": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      },
      "includeDefaults": {
        "location": "query",
        "type": "boolean",
        "required": false
      }
    }
  },
  "getActivitySegments": {
    "path": "/api/v1/activity/{id}/segments",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "getPowerVsHR": {
    "path": "/api/v1/activity/{id}/power-vs-hr{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      }
    }
  },
  "getActivityPowerSpikeModel": {
    "path": "/api/v1/activity/{id}/power-spike-model",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "getPowerHistogram": {
    "path": "/api/v1/activity/{id}/power-histogram",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "bucketSize": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      }
    }
  },
  "getActivityPowerCurve": {
    "path": "/api/v1/activity/{id}/power-curve{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "fatigue": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "listActivityPowerCurves_1": {
    "path": "/api/v1/activity/{id}/power-curves{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "types": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      },
      "fatigue": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      }
    }
  },
  "getPaceHistogram": {
    "path": "/api/v1/activity/{id}/pace-histogram",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "getActivityPaceCurve": {
    "path": "/api/v1/activity/{id}/pace-curve{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "gap": {
        "location": "query",
        "type": "boolean",
        "required": false
      },
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      }
    }
  },
  "getActivityMap": {
    "path": "/api/v1/activity/{id}/map",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "bounds": {
        "location": "query",
        "type": "array",
        "items": "number",
        "required": false
      },
      "boundsOnly": {
        "location": "query",
        "type": "boolean",
        "required": false
      },
      "weather": {
        "location": "query",
        "type": "boolean",
        "required": false
      }
    }
  },
  "getIntervalStats": {
    "path": "/api/v1/activity/{id}/interval-stats",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "start_index": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": true
      },
      "end_index": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": true
      }
    }
  },
  "getHRTrainingLoadModel": {
    "path": "/api/v1/activity/{id}/hr-load-model",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "getHRHistogram": {
    "path": "/api/v1/activity/{id}/hr-histogram",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "bucketSize": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      }
    }
  },
  "getActivityHRCurve": {
    "path": "/api/v1/activity/{id}/hr-curve{ext}",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "ext": {
        "location": "path",
        "type": "string",
        "required": false
      }
    }
  },
  "downloadActivityGpxFile": {
    "path": "/api/v1/activity/{id}/gpx-file",
    "scope": "ACTIVITY:READ",
    "kind": "bytes",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "power": {
        "location": "query",
        "type": "boolean",
        "required": false
      },
      "hr": {
        "location": "query",
        "type": "boolean",
        "required": false
      }
    }
  },
  "getGapHistogram": {
    "path": "/api/v1/activity/{id}/gap-histogram",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      }
    }
  },
  "downloadActivityFitFile": {
    "path": "/api/v1/activity/{id}/fit-file",
    "scope": "ACTIVITY:READ",
    "kind": "bytes",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "power": {
        "location": "query",
        "type": "boolean",
        "required": false
      },
      "hr": {
        "location": "query",
        "type": "boolean",
        "required": false
      }
    }
  },
  "findBestEfforts": {
    "path": "/api/v1/activity/{id}/best-efforts",
    "scope": "ACTIVITY:READ",
    "kind": "json",
    "parameters": {
      "id": {
        "location": "path",
        "type": "string",
        "required": true
      },
      "stream": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "duration": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "distance": {
        "location": "query",
        "type": "number",
        "format": "float",
        "required": false
      },
      "count": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "minValue": {
        "location": "query",
        "type": "number",
        "format": "float",
        "required": false
      },
      "excludeIntervals": {
        "location": "query",
        "type": "boolean",
        "required": false
      },
      "startIndex": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "endIndex": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      }
    }
  },
  "listEvents": {
    "path": "/api/v1/athlete/{id}/events{format}",
    "scope": "CALENDAR:READ",
    "kind": "json",
    "parameters": {
      "format": {
        "location": "path",
        "type": "string",
        "required": false
      },
      "oldest": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "newest": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "category": {
        "location": "query",
        "type": "array",
        "items": "string",
        "required": false
      },
      "limit": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "calendar_id": {
        "location": "query",
        "type": "integer",
        "format": "int32",
        "required": false
      },
      "ext": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "powerRange": {
        "location": "query",
        "type": "number",
        "format": "double",
        "required": false
      },
      "hrRange": {
        "location": "query",
        "type": "number",
        "format": "double",
        "required": false
      },
      "paceRange": {
        "location": "query",
        "type": "number",
        "format": "double",
        "required": false
      },
      "locale": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "resolve": {
        "location": "query",
        "type": "boolean",
        "required": false
      }
    }
  }
} as const);
export interface IntervalsParameters {
 readonly showWorkout:{readonly "workoutId":number};
 readonly getRecord:{readonly "date":string};
 readonly getWeatherConfig:{};
 readonly getAthleteTrainingPlan:{};
 readonly getAthleteRoute:{readonly "route_id":string|number;readonly "includePath"?:boolean};
 readonly showEvent:{readonly "eventId":number};
 readonly getCustomItem:{readonly "itemId":number};
 readonly getAthlete:{};
 readonly getSettings_1:{readonly "id":string};
 readonly listSettings:{};
 readonly getIntervals:{readonly "id":string};
 readonly getActivity:{readonly "id":string;readonly "intervals"?:boolean};
 readonly listWorkouts:{};
 readonly listFolders:{};
 readonly listCustomItems:{};
 readonly listActivities:{readonly "oldest":string;readonly "newest"?:string;readonly "route_id"?:string|number;readonly "limit"?:number;readonly "fields"?:readonly (string)[]};
 readonly downloadActivityFile:{readonly "id":string};
 readonly listPaceDistances:{};
 readonly downloadWorkouts:{readonly "ext":string;readonly "oldest":string;readonly "newest":string;readonly "powerRange"?:number;readonly "hrRange"?:number;readonly "paceRange"?:number;readonly "locale"?:string};
 readonly listTags:{};
 readonly listWellnessRecords:{readonly "oldest"?:string;readonly "newest"?:string;readonly "cols"?:readonly (string)[];readonly "fields"?:readonly (string)[]};
 readonly getForecast:{};
 readonly getSettings:{readonly "deviceClass":string};
 readonly checkMerge:{readonly "route_id":string|number;readonly "other_id":string|number};
 readonly listAthleteRoutes:{};
 readonly getAthleteProfile:{};
 readonly getPowerHRCurve:{readonly "start":string;readonly "end":string;readonly "type"?:"Ride"|"Run"|"Swim"|"WeightTraining"|"Hike"|"Walk"|"AlpineSki"|"BackcountrySki"|"Badminton"|"Canoeing"|"Crossfit"|"EBikeRide"|"EMountainBikeRide"|"Elliptical"|"Golf"|"GravelRide"|"TrackRide"|"Handcycle"|"HighIntensityIntervalTraining"|"Hockey"|"IceSkate"|"InlineSkate"|"Kayaking"|"Kitesurf"|"MountainBikeRide"|"Cyclocross"|"NordicSki"|"OpenWaterSwim"|"Padel"|"Pilates"|"Pickleball"|"Racquetball"|"Rugby"|"RockClimbing"|"RollerSki"|"Rowing"|"Sail"|"Skateboard"|"Snowboard"|"Snowshoe"|"Soccer"|"Squash"|"StairStepper"|"StandUpPaddling"|"Surfing"|"TableTennis"|"Tennis"|"TrailRun"|"Transition"|"Velomobile"|"VirtualRide"|"VirtualRow"|"VirtualRun"|"VirtualSki"|"WaterSport"|"Wheelchair"|"Windsurf"|"Workout"|"Yoga"|"Other";readonly "filters"?:readonly Json[]};
 readonly listAthletePowerCurves:{readonly "newest"?:string;readonly "curves"?:readonly (string)[];readonly "type":"Ride"|"Run"|"Swim"|"WeightTraining"|"Hike"|"Walk"|"AlpineSki"|"BackcountrySki"|"Badminton"|"Canoeing"|"Crossfit"|"EBikeRide"|"EMountainBikeRide"|"Elliptical"|"Golf"|"GravelRide"|"TrackRide"|"Handcycle"|"HighIntensityIntervalTraining"|"Hockey"|"IceSkate"|"InlineSkate"|"Kayaking"|"Kitesurf"|"MountainBikeRide"|"Cyclocross"|"NordicSki"|"OpenWaterSwim"|"Padel"|"Pilates"|"Pickleball"|"Racquetball"|"Rugby"|"RockClimbing"|"RollerSki"|"Rowing"|"Sail"|"Skateboard"|"Snowboard"|"Snowshoe"|"Soccer"|"Squash"|"StairStepper"|"StandUpPaddling"|"Surfing"|"TableTennis"|"Tennis"|"TrailRun"|"Transition"|"Velomobile"|"VirtualRide"|"VirtualRow"|"VirtualRun"|"VirtualSki"|"WaterSport"|"Wheelchair"|"Windsurf"|"Workout"|"Yoga"|"Other";readonly "includeRanks"?:boolean;readonly "subMaxEfforts"?:number;readonly "now"?:string;readonly "pmType"?:"MS_2P"|"MORTON_3P"|"FFT_CURVES"|"ECP";readonly "filters"?:readonly Json[];readonly "f1"?:readonly Json[];readonly "f2"?:readonly Json[];readonly "f3"?:readonly Json[]};
 readonly listAthletePaceCurves:{readonly "newest"?:string;readonly "curves"?:readonly (string)[];readonly "type"?:"Ride"|"Run"|"Swim"|"WeightTraining"|"Hike"|"Walk"|"AlpineSki"|"BackcountrySki"|"Badminton"|"Canoeing"|"Crossfit"|"EBikeRide"|"EMountainBikeRide"|"Elliptical"|"Golf"|"GravelRide"|"TrackRide"|"Handcycle"|"HighIntensityIntervalTraining"|"Hockey"|"IceSkate"|"InlineSkate"|"Kayaking"|"Kitesurf"|"MountainBikeRide"|"Cyclocross"|"NordicSki"|"OpenWaterSwim"|"Padel"|"Pilates"|"Pickleball"|"Racquetball"|"Rugby"|"RockClimbing"|"RollerSki"|"Rowing"|"Sail"|"Skateboard"|"Snowboard"|"Snowshoe"|"Soccer"|"Squash"|"StairStepper"|"StandUpPaddling"|"Surfing"|"TableTennis"|"Tennis"|"TrailRun"|"Transition"|"Velomobile"|"VirtualRide"|"VirtualRow"|"VirtualRun"|"VirtualSki"|"WaterSport"|"Wheelchair"|"Windsurf"|"Workout"|"Yoga"|"Other";readonly "includeRanks"?:boolean;readonly "subMaxEfforts"?:number;readonly "now"?:string;readonly "gap"?:boolean;readonly "pmType"?:"CS";readonly "filters"?:readonly Json[];readonly "f1"?:readonly Json[];readonly "f2"?:readonly Json[];readonly "f3"?:readonly Json[]};
 readonly getAthleteMMPModel:{readonly "type":"Ride"|"Run"|"Swim"|"WeightTraining"|"Hike"|"Walk"|"AlpineSki"|"BackcountrySki"|"Badminton"|"Canoeing"|"Crossfit"|"EBikeRide"|"EMountainBikeRide"|"Elliptical"|"Golf"|"GravelRide"|"TrackRide"|"Handcycle"|"HighIntensityIntervalTraining"|"Hockey"|"IceSkate"|"InlineSkate"|"Kayaking"|"Kitesurf"|"MountainBikeRide"|"Cyclocross"|"NordicSki"|"OpenWaterSwim"|"Padel"|"Pilates"|"Pickleball"|"Racquetball"|"Rugby"|"RockClimbing"|"RollerSki"|"Rowing"|"Sail"|"Skateboard"|"Snowboard"|"Snowshoe"|"Soccer"|"Squash"|"StairStepper"|"StandUpPaddling"|"Surfing"|"TableTennis"|"Tennis"|"TrailRun"|"Transition"|"Velomobile"|"VirtualRide"|"VirtualRow"|"VirtualRun"|"VirtualSki"|"WaterSport"|"Wheelchair"|"Windsurf"|"Workout"|"Yoga"|"Other"};
 readonly listAthleteHRCurves:{readonly "newest"?:string;readonly "curves"?:readonly (string)[];readonly "type"?:"Ride"|"Run"|"Swim"|"WeightTraining"|"Hike"|"Walk"|"AlpineSki"|"BackcountrySki"|"Badminton"|"Canoeing"|"Crossfit"|"EBikeRide"|"EMountainBikeRide"|"Elliptical"|"Golf"|"GravelRide"|"TrackRide"|"Handcycle"|"HighIntensityIntervalTraining"|"Hockey"|"IceSkate"|"InlineSkate"|"Kayaking"|"Kitesurf"|"MountainBikeRide"|"Cyclocross"|"NordicSki"|"OpenWaterSwim"|"Padel"|"Pilates"|"Pickleball"|"Racquetball"|"Rugby"|"RockClimbing"|"RollerSki"|"Rowing"|"Sail"|"Skateboard"|"Snowboard"|"Snowshoe"|"Soccer"|"Squash"|"StairStepper"|"StandUpPaddling"|"Surfing"|"TableTennis"|"Tennis"|"TrailRun"|"Transition"|"Velomobile"|"VirtualRide"|"VirtualRow"|"VirtualRun"|"VirtualSki"|"WaterSport"|"Wheelchair"|"Windsurf"|"Workout"|"Yoga"|"Other";readonly "subMaxEfforts"?:number;readonly "now"?:string;readonly "filters"?:readonly Json[];readonly "f1"?:readonly Json[];readonly "f2"?:readonly Json[];readonly "f3"?:readonly Json[]};
 readonly listGear:{};
 readonly listFitnessModelEvents:{};
 readonly downloadWorkout_1:{readonly "eventId":number};
 readonly listTags_1:{};
 readonly getAthleteConnections:{};
 readonly getAthleteSummary:{readonly "start"?:string;readonly "end"?:string;readonly "tags"?:readonly (string)[]};
 readonly listTags_2:{};
 readonly listActivityPowerCurves:{readonly "oldest":string;readonly "newest":string;readonly "filters"?:readonly Json[];readonly "secs"?:readonly (number)[];readonly "type"?:"Ride"|"Run"|"Swim"|"WeightTraining"|"Hike"|"Walk"|"AlpineSki"|"BackcountrySki"|"Badminton"|"Canoeing"|"Crossfit"|"EBikeRide"|"EMountainBikeRide"|"Elliptical"|"Golf"|"GravelRide"|"TrackRide"|"Handcycle"|"HighIntensityIntervalTraining"|"Hockey"|"IceSkate"|"InlineSkate"|"Kayaking"|"Kitesurf"|"MountainBikeRide"|"Cyclocross"|"NordicSki"|"OpenWaterSwim"|"Padel"|"Pilates"|"Pickleball"|"Racquetball"|"Rugby"|"RockClimbing"|"RollerSki"|"Rowing"|"Sail"|"Skateboard"|"Snowboard"|"Snowshoe"|"Soccer"|"Squash"|"StairStepper"|"StandUpPaddling"|"Surfing"|"TableTennis"|"Tennis"|"TrailRun"|"Transition"|"Velomobile"|"VirtualRide"|"VirtualRow"|"VirtualRun"|"VirtualSki"|"WaterSport"|"Wheelchair"|"Windsurf"|"Workout"|"Yoga"|"Other";readonly "fatigue"?:string};
 readonly listActivityPaceCurves:{readonly "oldest":string;readonly "newest":string;readonly "type"?:"Ride"|"Run"|"Swim"|"WeightTraining"|"Hike"|"Walk"|"AlpineSki"|"BackcountrySki"|"Badminton"|"Canoeing"|"Crossfit"|"EBikeRide"|"EMountainBikeRide"|"Elliptical"|"Golf"|"GravelRide"|"TrackRide"|"Handcycle"|"HighIntensityIntervalTraining"|"Hockey"|"IceSkate"|"InlineSkate"|"Kayaking"|"Kitesurf"|"MountainBikeRide"|"Cyclocross"|"NordicSki"|"OpenWaterSwim"|"Padel"|"Pilates"|"Pickleball"|"Racquetball"|"Rugby"|"RockClimbing"|"RollerSki"|"Rowing"|"Sail"|"Skateboard"|"Snowboard"|"Snowshoe"|"Soccer"|"Squash"|"StairStepper"|"StandUpPaddling"|"Surfing"|"TableTennis"|"Tennis"|"TrailRun"|"Transition"|"Velomobile"|"VirtualRide"|"VirtualRow"|"VirtualRun"|"VirtualSki"|"WaterSport"|"Wheelchair"|"Windsurf"|"Workout"|"Yoga"|"Other";readonly "filters"?:readonly Json[];readonly "distances"?:readonly (number)[];readonly "gap"?:boolean};
 readonly listActivityHRCurves:{readonly "oldest":string;readonly "newest":string;readonly "filters"?:readonly Json[];readonly "secs"?:readonly (number)[];readonly "type"?:"Ride"|"Run"|"Swim"|"WeightTraining"|"Hike"|"Walk"|"AlpineSki"|"BackcountrySki"|"Badminton"|"Canoeing"|"Crossfit"|"EBikeRide"|"EMountainBikeRide"|"Elliptical"|"Golf"|"GravelRide"|"TrackRide"|"Handcycle"|"HighIntensityIntervalTraining"|"Hockey"|"IceSkate"|"InlineSkate"|"Kayaking"|"Kitesurf"|"MountainBikeRide"|"Cyclocross"|"NordicSki"|"OpenWaterSwim"|"Padel"|"Pilates"|"Pickleball"|"Racquetball"|"Rugby"|"RockClimbing"|"RollerSki"|"Rowing"|"Sail"|"Skateboard"|"Snowboard"|"Snowshoe"|"Soccer"|"Squash"|"StairStepper"|"StandUpPaddling"|"Surfing"|"TableTennis"|"Tennis"|"TrailRun"|"Transition"|"Velomobile"|"VirtualRide"|"VirtualRow"|"VirtualRun"|"VirtualSki"|"WaterSport"|"Wheelchair"|"Windsurf"|"Workout"|"Yoga"|"Other"};
 readonly searchForActivitiesFull:{readonly "q":string;readonly "limit"?:number};
 readonly searchForActivities:{readonly "q":string;readonly "limit"?:number};
 readonly searchForIntervals:{readonly "minSecs":number;readonly "maxSecs":number;readonly "minIntensity":number;readonly "maxIntensity":number;readonly "type"?:"AUTO"|"POWER"|"HR"|"PACE";readonly "minReps"?:number;readonly "maxReps"?:number;readonly "limit"?:number};
 readonly downloadActivitiesAsCSV:{};
 readonly listActivitiesAround:{readonly "activity_id":string;readonly "route_id"?:string|number;readonly "limit"?:number};
 readonly listPaceDistancesForSport:{readonly "id":string};
 readonly listMatchingActivities:{readonly "id":string;readonly "oldest"?:string;readonly "newest"?:string};
 readonly getActivities:{readonly "ids":readonly (string)[];readonly "intervals"?:boolean};
 readonly getActivityWeatherSummary:{readonly "id":string;readonly "start_index"?:number;readonly "end_index"?:number;readonly "descr_config"?:string};
 readonly getTimeAtHR:{readonly "id":string};
 readonly getActivityStreams:{readonly "id":string;readonly "types"?:readonly (string)[];readonly "includeDefaults"?:boolean};
 readonly getActivitySegments:{readonly "id":string};
 readonly getPowerVsHR:{readonly "id":string};
 readonly getActivityPowerSpikeModel:{readonly "id":string};
 readonly getPowerHistogram:{readonly "id":string;readonly "bucketSize"?:number};
 readonly getActivityPowerCurve:{readonly "id":string;readonly "fatigue"?:string};
 readonly listActivityPowerCurves_1:{readonly "id":string;readonly "types"?:readonly (string)[];readonly "fatigue"?:readonly (string)[]};
 readonly getPaceHistogram:{readonly "id":string};
 readonly getActivityPaceCurve:{readonly "id":string;readonly "gap"?:boolean};
 readonly getActivityMap:{readonly "id":string;readonly "bounds"?:readonly (number)[];readonly "boundsOnly"?:boolean;readonly "weather"?:boolean};
 readonly getIntervalStats:{readonly "id":string;readonly "start_index":number;readonly "end_index":number};
 readonly getHRTrainingLoadModel:{readonly "id":string};
 readonly getHRHistogram:{readonly "id":string;readonly "bucketSize"?:number};
 readonly getActivityHRCurve:{readonly "id":string};
 readonly downloadActivityGpxFile:{readonly "id":string;readonly "power"?:boolean;readonly "hr"?:boolean};
 readonly getGapHistogram:{readonly "id":string};
 readonly downloadActivityFitFile:{readonly "id":string;readonly "power"?:boolean;readonly "hr"?:boolean};
 readonly findBestEfforts:{readonly "id":string;readonly "stream":string;readonly "duration"?:number;readonly "distance"?:number;readonly "count"?:number;readonly "minValue"?:number;readonly "excludeIntervals"?:boolean;readonly "startIndex"?:number;readonly "endIndex"?:number};
 readonly listEvents:{readonly "oldest"?:string;readonly "newest"?:string;readonly "category"?:readonly (string)[];readonly "limit"?:number;readonly "calendar_id"?:number;readonly "ext"?:string;readonly "powerRange"?:number;readonly "hrRange"?:number;readonly "paceRange"?:number;readonly "locale"?:string;readonly "resolve"?:boolean};
}
export type IntervalsOperation=keyof IntervalsParameters;
