// src/integrations/intervals/cloud/intervals.ts
import { CloudError, parseCloudJson } from "./helpers.js";

// src/integrations/intervals/cloud/intervals-routes.ts
function freeze(value) {
  if (value && typeof value === "object") {
    for (const child of Object.values(value)) freeze(child);
    Object.freeze(value);
  }
  return value;
}
var intervalsRoutes = freeze({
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
});

// src/integrations/intervals/cloud/intervals.ts
var origin = "https://intervals.icu";
var base = origin + "/api/v1";
var day = 864e5;
var encoder = new TextEncoder();
var object = (v) => {
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new CloudError("protocol");
  return v;
};
function text(v, max = 512) {
  if (typeof v !== "string" || !v.length || v.length > max || /[\x00-\x1f\x7f]/.test(v)) throw new CloudError("invalid-input");
  return v;
}
function secret(v) {
  const s = text(v, 16384);
  if (/\s/.test(s)) throw new CloudError("invalid-input");
  return s;
}
function integer(v, min = 0, max = Number.MAX_SAFE_INTEGER) {
  if (!Number.isSafeInteger(v) || v < min || v > max) throw new CloudError("invalid-input");
  return v;
}
function id(v) {
  const s = typeof v === "number" ? String(integer(v, 1)) : text(v, 128);
  if (!/^[A-Za-z0-9_-]+$/.test(s) || s === "0") throw new CloudError("protocol");
  return s;
}
var hex = (v) => Array.from(v, (b) => b.toString(16).padStart(2, "0")).join("");
var hash = async (v) => hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(v))));
function localDate(v, dateOnly = false) {
  const s = text(v, 19);
  if (!/^\d{4}-\d\d-\d\d(?:T\d\d:\d\d:\d\d)?$/.test(s) || dateOnly && s.length !== 10) throw new CloudError("invalid-input");
  const value = Date.parse(s + (s.length === 10 ? "T00:00:00Z" : "Z"));
  if (!Number.isFinite(value) || new Date(value).toISOString().slice(0, s.length) !== s) throw new CloudError("invalid-input");
  return s;
}
var calendarMs = (v) => Date.parse(localDate(v) + (v.length === 10 ? "T00:00:00Z" : "Z"));
var dateAt = (ms) => new Date(ms).toISOString().slice(0, 10);
var localAt = (ms) => new Date(ms).toISOString().slice(0, 19);
var intervalsReadScopes = Object.freeze(["ACTIVITY:READ", "WELLNESS:READ", "CALENDAR:READ", "LIBRARY:READ", "SETTINGS:READ"]);
var intervalsRedactedKeys = Object.freeze(["icu_api_key", "icu_friend_invite_token", "shareToken", "password", "access_token", "refresh_token", "client_secret"]);
function clean(value, depth = 0) {
  if (depth > 64) throw new CloudError("capacity");
  if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
  if (value && typeof value === "object") {
    const out = /* @__PURE__ */ Object.create(null);
    for (const [k, v] of Object.entries(value)) if (!intervalsRedactedKeys.includes(k)) out[k] = clean(v, depth + 1);
    return out;
  }
  return value;
}
function scopes(value) {
  const list = typeof value === "string" ? value.split(/[\s,]+/) : value;
  if (!Array.isArray(list) || !list.length || list.length > 5 || list.some((s) => !intervalsReadScopes.includes(s))) throw new CloudError("forbidden");
  return [...new Set(list)].sort();
}
function headers(auth) {
  if (auth?.kind === "api-key") {
    const key = secret(auth.apiKey);
    if (!/^[\x21-\x7e]+$/.test(key) || key.includes(":")) throw new CloudError("invalid-input");
    return Object.freeze({ authorization: "Basic " + btoa("API_KEY:" + key), accept: "application/json" });
  }
  if (auth?.kind !== "oauth2") throw new CloudError("invalid-input");
  scopes(auth.scopes);
  return Object.freeze({ authorization: "Bearer " + secret(auth.accessToken), accept: "application/json" });
}
function routeFor(operation) {
  if (typeof operation !== "string" || !Object.hasOwn(intervalsRoutes, operation)) throw new CloudError("invalid-input");
  return intervalsRoutes[operation];
}
function parameter(name, value, p) {
  if (p.type === "boolean") {
    if (typeof value !== "boolean") throw new CloudError("invalid-input");
    return String(value);
  }
  if (p.type === "integer") {
    if (typeof value === "string" && p.format === "int64") {
      if (!/^[0-9]{1,32}$/.test(value)) throw new CloudError("invalid-input");
      return value;
    }
    return String(integer(value, 0, p.format === "int32" ? 2147483647 : Number.MAX_SAFE_INTEGER));
  }
  if (p.type === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) throw new CloudError("invalid-input");
    return String(value);
  }
  if (p.type === "array") {
    if (!Array.isArray(value) || value.length > 128) throw new CloudError("invalid-input");
    if (p.items === "json") {
      const s2 = JSON.stringify(value);
      if (s2.length > 8192) throw new CloudError("capacity");
      for (const v of value) object(v);
      return s2;
    }
    return value.map((v) => {
      const s2 = p.items === "integer" ? String(integer(v)) : p.items === "number" ? typeof v === "number" && Number.isFinite(v) ? String(v) : (() => {
        throw new CloudError("invalid-input");
      })() : text(v, 512);
      if (s2.includes(",")) throw new CloudError("invalid-input");
      return s2;
    }).join(",");
  }
  const s = text(value, 8192);
  if (p.values && !p.values.includes(s)) throw new CloudError("invalid-input");
  if (["oldest", "newest", "date", "now", "start", "end"].includes(name)) return localDate(s, name === "date");
  if (p.location === "path") return id(s);
  return s;
}
function urlFor(operation, input, format = "json") {
  const route = routeFor(operation), params = input === void 0 ? {} : object(input);
  if (Object.keys(params).length > 40) throw new CloudError("invalid-input");
  for (const key of Object.keys(params)) if (!Object.hasOwn(route.parameters, key) || route.parameters[key].location === "path" && ["ext", "format"].includes(key)) throw new CloudError("invalid-input");
  let path = route.path.replace("{athleteId}", "0");
  if (path.startsWith("/api/v1/athlete/{id}")) path = path.replace("{id}", "0");
  const q = new URLSearchParams();
  for (const [name, p] of Object.entries(route.parameters)) {
    if (p.location === "path" && ["ext", "format"].includes(name)) {
      const suffix = format === "json" ? "" : "." + format;
      path = path.replace("{" + name + "}", suffix);
      continue;
    }
    const value = params[name];
    if (value === void 0) {
      if (p.required) throw new CloudError("invalid-input");
      continue;
    }
    if (name === "ext" && p.location === "query" && !["zwo", "mrc", "erg", "fit"].includes(value)) throw new CloudError("invalid-input");
    const encoded = name === "ids" ? Array.isArray(value) && value.length > 0 ? value.map(id).join(",") : (() => {
      throw new CloudError("invalid-input");
    })() : parameter(name, value, p);
    if (name === "ids" && encoded.split(",").length > 100) throw new CloudError("capacity");
    if (p.location === "path") path = path.replace("{" + name + "}", encodeURIComponent(encoded));
    else q.set(name, encoded);
  }
  if (path.includes("{")) throw new CloudError("invalid-input");
  if (params.oldest !== void 0 && params.newest !== void 0 && String(params.oldest) > String(params.newest) || params.start !== void 0 && params.end !== void 0 && String(params.start) > String(params.end)) throw new CloudError("invalid-input");
  if (params.limit !== void 0) integer(params.limit, 1, 1e4);
  if (operation === "findBestEfforts" && params.duration === void 0 && params.distance === void 0) throw new CloudError("invalid-input");
  if (params.start_index !== void 0 && params.end_index !== void 0 && params.start_index > params.end_index) throw new CloudError("invalid-input");
  return origin + path + (q.size ? "?" + q : "");
}
function parseIntervalsRateHeaders(values, nowMs) {
  integer(nowMs);
  const lower = Object.fromEntries(Object.entries(values).map(([k, v]) => [k.toLowerCase(), v]));
  const pair = (v) => {
    if (!v || !/^\d+\s*,\s*\d+$/.test(v)) return;
    const a = v.split(",").map(Number);
    return a.every(Number.isSafeInteger) ? a : void 0;
  };
  const limit = pair(lower["x-ratelimit-limit"]), remaining = pair(lower["x-ratelimit-remaining"]);
  if (!limit || !remaining || limit.some((n, i) => n < 1 || remaining[i] > n)) return null;
  const notBeforeMs = Math.max(remaining[0] === 0 ? nowMs + 9e5 : 0, remaining[1] === 0 ? (Math.floor(nowMs / day) + 1) * day : 0);
  return { rolling15Minutes: { limit: limit[0], remaining: remaining[0] }, utcDay: { limit: limit[1], remaining: remaining[1] }, notBeforeMs };
}
function createIntervalsDataClient(options) {
  if (typeof options.request !== "function") throw new CloudError("invalid-input");
  const h = headers(options.authentication), subject = options.providerUserId === void 0 ? void 0 : id(options.providerUserId);
  const allowed = (operation) => {
    const r = routeFor(operation);
    if (options.authentication.kind === "oauth2" && !options.authentication.scopes.includes(r.scope) || operation === "getAthleteSummary" && options.authentication.kind === "api-key") throw new CloudError("forbidden");
    return r;
  };
  const owned = (row, key, expected = subject) => {
    if (expected !== void 0 && row[key] !== void 0 && id(row[key]) !== expected) throw new CloudError("forbidden");
  };
  async function perform(operation, input) {
    const response = await options.request({ url: urlFor(operation, input), headers: h, numericMode: "lossless-integers" });
    return { data: clean(response.data), headers: response.headers };
  }
  async function parent(activityId) {
    allowed("getActivity");
    const key = id(activityId), row = object((await perform("getActivity", { id: key, intervals: false })).data);
    if (id(row.id) !== key || row.icu_athlete_id === void 0 || subject === void 0) throw new CloudError("forbidden");
    owned(row, "icu_athlete_id");
    if (row.source === "STRAVA") throw new CloudError("forbidden");
    return row;
  }
  async function readRaw(operation, input) {
    const r = allowed(operation);
    if (r.kind !== "json") throw new CloudError("invalid-input");
    const p = input;
    urlFor(operation, input);
    if (r.path.startsWith("/api/v1/activity/") && operation !== "getActivity") await parent(p.id);
    const result = await perform(operation, input), data = result.data;
    if (operation === "getAthlete") {
      const row = object(data);
      id(row.id);
      owned(row, "id");
    }
    if (operation === "getActivity") {
      const row = object(data);
      if (id(row.id) !== id(p.id)) throw new CloudError("protocol");
      if (subject !== void 0) {
        if (row.icu_athlete_id === void 0) throw new CloudError("forbidden");
        owned(row, "icu_athlete_id");
      }
    }
    if (["listActivities", "getActivities", "listActivitiesAround", "listMatchingActivities", "searchForActivitiesFull", "searchForActivities"].includes(operation) && Array.isArray(data)) for (const v of data) owned(object(v), "icu_athlete_id");
    if (operation === "showEvent" || operation === "listEvents") for (const v of Array.isArray(data) ? data : [data]) owned(object(v), "athlete_id");
    if (operation === "getAthleteSummary") {
      if (subject === void 0 || !Array.isArray(data)) throw new CloudError("forbidden");
      for (const v of data) {
        const row = object(v);
        if (row.athlete_id === void 0) throw new CloudError("protocol");
        owned(row, "athlete_id");
      }
    }
    return result;
  }
  const read = readRaw;
  const json = async (operation, input) => (await read(operation, input)).data;
  return Object.freeze({
    read,
    athlete: Object.freeze({ get: () => json("getAthlete", {}), profile: () => json("getAthleteProfile", {}), connections: () => json("getAthleteConnections", {}), sportSettings: () => json("listSettings", {}), trainingPlan: () => json("getAthleteTrainingPlan", {}), gear: () => json("listGear", {}), routes: () => json("listAthleteRoutes", {}), customItems: () => json("listCustomItems", {}) }),
    activities: Object.freeze({ list: (input) => json("listActivities", input), get: (activityId) => json("getActivity", { id: activityId, intervals: true }), streams: (activityId, input = {}) => json("getActivityStreams", { ...input, id: activityId }), intervals: (activityId) => json("getIntervals", { id: activityId }) }),
    wellness: Object.freeze({ list: (input = {}) => json("listWellnessRecords", input), get: (date) => json("getRecord", { date }) }),
    calendar: Object.freeze({ list: (input = {}) => json("listEvents", input), get: (eventId) => json("showEvent", { eventId }), tags: () => json("listTags_1", {}) }),
    library: Object.freeze({ folders: () => json("listFolders", {}), workouts: () => json("listWorkouts", {}), workout: (workoutId) => json("showWorkout", { workoutId }), tags: () => json("listTags", {}) })
  });
}
function createIntervalsFileClient(options) {
  if (typeof options.requestBytes !== "function") throw new CloudError("invalid-input");
  const maxResponseBytes = integer(options.maxResponseBytes ?? 8 * 1024 * 1024, 1, 32 * 1024 * 1024), api = createIntervalsDataClient(options), h = headers(options.authentication);
  return Object.freeze({ async download(operation, input, format = "csv") {
    const r = routeFor(operation);
    if (options.authentication.kind === "oauth2" && !options.authentication.scopes.includes(r.scope) || operation === "getAthleteSummary" && options.authentication.kind === "api-key") throw new CloudError("forbidden");
    const extensible = /\{(?:ext|format)\}/.test(r.path);
    if (r.kind !== "bytes" && !extensible) throw new CloudError("invalid-input");
    if (operation === "downloadWorkout_1") {
      if (!["zwo", "mrc", "erg", "fit"].includes(format)) throw new CloudError("invalid-input");
    } else if (!["csv"].includes(format)) throw new CloudError("invalid-input");
    const url = urlFor(operation, input, r.kind === "bytes" && operation !== "downloadWorkout_1" ? "json" : format);
    if (r.path.startsWith("/api/v1/activity/")) {
      const p = input;
      const parent = object((await api.read("getActivity", { id: id(p.id), intervals: false })).data);
      if (parent.icu_athlete_id === void 0 || options.providerUserId === void 0 || id(parent.icu_athlete_id) !== id(options.providerUserId) || parent.source === "STRAVA") throw new CloudError("forbidden");
    }
    const result = await options.requestBytes({ url, headers: { ...h, accept: "application/octet-stream" }, maxResponseBytes });
    if (!(result.bytes instanceof Uint8Array) || result.bytes.length > maxResponseBytes) throw new CloudError("capacity");
    return { bytes: result.bytes.slice(), contentType: text(result.contentType, 256) };
  } });
}
function oauthConfig(input) {
  const clientId = secret(input.clientId), clientSecret = input.clientSecret === void 0 ? void 0 : secret(input.clientSecret);
  let u;
  try {
    u = new URL(input.redirectUri);
  } catch {
    throw new CloudError("invalid-input");
  }
  if (u.username || u.password || u.hash || u.protocol !== "https:" && !(u.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname))) throw new CloudError("invalid-input");
  return { clientId, clientSecret, redirectUri: u.href };
}
function createIntervalsOAuthClient(input) {
  const config = oauthConfig(input);
  return Object.freeze({ async exchange(options) {
    if (!/^[A-Za-z0-9._~-]{43,128}$/.test(options.verifier)) throw new CloudError("forbidden");
    const ceiling = scopes(options.requestedScopes ?? intervalsReadScopes);
    const fields = { client_id: config.clientId, code: secret(options.code), code_verifier: options.verifier, ...config.clientSecret ? { client_secret: config.clientSecret } : {} };
    const raw = object((await options.request({ url: origin + "/api/oauth/token", method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(fields).toString(), numericMode: "lossless-integers" })).data);
    if (raw.expires_in !== void 0 || raw.expires_at !== void 0 || raw.refresh_token !== void 0) throw new CloudError("protocol");
    if (typeof raw.token_type !== "string" || raw.token_type.toLowerCase() !== "bearer") throw new CloudError("protocol");
    const granted = scopes(raw.scope);
    if (granted.some((s) => !ceiling.includes(s))) throw new CloudError("forbidden");
    return { kind: "oauth2", accessToken: secret(raw.access_token), scopes: granted, providerData: { athlete: clean(object(raw.athlete)) } };
  } });
}
async function revokeIntervalsAccess(options) {
  await options.request({ url: base + "/disconnect-app", method: "DELETE", headers: { authorization: "Bearer " + secret(options.accessToken) }, allowEmptyResponse: true });
}
function createIntervalsProvider(options) {
  const providerId = text(options.id ?? "intervals", 128), kind = options.authentication?.kind;
  if (!/^[A-Za-z0-9][A-Za-z0-9._:@-]*$/.test(providerId) || !["api-key", "oauth2"].includes(kind)) throw new CloudError("invalid-input");
  const requested = scopes(options.scopes ?? intervalsReadScopes);
  if (!requested.includes("SETTINGS:READ")) throw new CloudError("forbidden");
  const historyStart = options.historyStart === void 0 ? void 0 : localDate(options.historyStart, true), overlap = integer(options.overlapDays ?? 7, 1, 3660), future = integer(options.futureCalendarDays ?? 42, 0, 3660), windowDays = integer(options.windowDays ?? 30, 1, 366), size = integer(options.pageSize ?? 100, 1, 250), maxWindows = integer(options.maxWindowsPerCycle ?? 1e4, 1, 1e6), interval = integer(options.minimumSyncIntervalMs ?? 36e5, 6e4, 31536e6), fullEvery = integer(options.fullReconciliationMs ?? Math.max(7 * day, interval), interval, 31536e6);
  const streamTypes = options.streamTypes === void 0 ? void 0 : [...options.streamTypes];
  if (streamTypes) {
    if (!streamTypes.length || streamTypes.length > 64 || streamTypes.some((t) => !text(t, 128) || t.includes(","))) throw new CloudError("invalid-input");
  }
  const oauth = options.authentication.kind === "oauth2" ? oauthConfig(options.authentication) : void 0;
  const sealingBytes = options.authentication.kind === "oauth2" ? options.authentication.credentialBindingKey?.slice() ?? (oauth?.clientSecret ? encoder.encode(oauth.clientSecret) : void 0) : void 0;
  if (oauth && (!sealingBytes || sealingBytes.length < 16 || sealingBytes.length > 16384)) throw new CloudError("invalid-input");
  const key = sealingBytes ? crypto.subtle.importKey("raw", sealingBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]) : void 0;
  const tag = hash(JSON.stringify([providerId, kind, oauth?.clientId ?? null, historyStart ?? null, overlap, future, windowDays, size, maxWindows, fullEvery, streamTypes ?? null]));
  const message = (c, athlete) => encoder.encode(JSON.stringify([providerId, oauth?.clientId ?? null, oauth?.redirectUri ?? null, c.kind, c.accessToken, c.refreshToken ?? null, c.expiresAtMs ?? null, c.scopes, athlete]));
  async function validate(c) {
    const granted = scopes(c.scopes);
    if (c.kind !== kind || granted.some((s) => !requested.includes(s)) || c.refreshToken !== void 0 || c.expiresAtMs !== void 0) throw new CloudError("forbidden");
    if (oauth) {
      const p = object(c.providerData), binding = text(p.binding, 64), athlete = object(p.athlete);
      if (!/^[a-f0-9]{64}$/.test(binding) || !await crypto.subtle.verify("HMAC", await key, Uint8Array.from(binding.match(/../g), (s) => parseInt(s, 16)), message(c, athlete))) throw new CloudError("forbidden");
    }
  }
  function api(ctx) {
    return createIntervalsDataClient({ request: async (input) => {
      const response = await ctx.request(input), quota = parseIntervalsRateHeaders(response.headers, ctx.nowMs);
      if (quota?.notBeforeMs) await ctx.deferRequestsUntil(quota.notBeforeMs);
      return response;
    }, authentication: ctx.credential.kind === "api-key" ? { kind: "api-key", apiKey: ctx.credential.accessToken } : { kind: "oauth2", accessToken: ctx.credential.accessToken, scopes: ctx.credential.scopes }, ...ctx.target.providerUserId ? { providerUserId: ctx.target.providerUserId } : {} });
  }
  const snapshots = {
    profile: { op: "getAthlete", scope: "SETTINGS:READ" },
    connections: { op: "getAthleteConnections", scope: "SETTINGS:READ" },
    "sport-settings": { op: "listSettings", scope: "SETTINGS:READ" },
    "training-plan": { op: "getAthleteTrainingPlan", scope: "SETTINGS:READ" },
    gear: { op: "listGear", scope: "SETTINGS:READ" },
    "custom-items": { op: "listCustomItems", scope: "SETTINGS:READ" },
    "fitness-model-events": { op: "listFitnessModelEvents", scope: "CALENDAR:READ" },
    "library-folders": { op: "listFolders", scope: "LIBRARY:READ" },
    "library-workouts": { op: "listWorkouts", scope: "LIBRARY:READ" }
  };
  const metrics = {};
  for (const [name, entry] of Object.entries(snapshots)) metrics[name] = { scopes: [entry.scope], minIntervalMs: interval };
  for (const [name, scope] of Object.entries({ activities: "ACTIVITY:READ", "activity-details": "ACTIVITY:READ", "activity-intervals": "ACTIVITY:READ", wellness: "WELLNESS:READ", calendar: "CALENDAR:READ", ...streamTypes ? { "activity-streams": "ACTIVITY:READ" } : {} })) metrics[name] = { scopes: [scope], minIntervalMs: interval, objectReconciliation: true };
  async function record(raw, key2) {
    const row = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : void 0, stamp = row?.start_date;
    const observed = typeof stamp === "string" && /^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(stamp) ? Date.parse(stamp) : void 0;
    return { id: key2, revision: await hash(JSON.stringify(raw)), ...observed !== void 0 && Number.isSafeInteger(observed) ? { observedTimeMs: observed } : {}, data: raw };
  }
  async function exact(ctx, metric, key2) {
    const client = api(ctx);
    try {
      if (metric === "wellness") {
        const value2 = object((await client.read("getRecord", { date: localDate(key2, true) })).data);
        if (value2.id !== key2) throw new CloudError("protocol");
        return record(value2, key2);
      }
      if (metric === "calendar") {
        const value2 = object((await client.read("showEvent", { eventId: integer(Number(key2), 1, 2147483647) })).data);
        if (id(value2.id) !== key2) throw new CloudError("protocol");
        return record(value2, key2);
      }
      const value = object((await client.read("getActivity", { id: key2, intervals: metric === "activity-details" })).data);
      if (metric === "activities" || metric === "activity-details") return record(value, key2);
      const request = async (input) => input.url === base + "/activity/" + encodeURIComponent(key2) + "?intervals=false" ? { data: value, headers: {} } : ctx.request(input);
      const detailClient = api({ ...ctx, request });
      const response = metric === "activity-intervals" ? await detailClient.read("getIntervals", { id: key2 }) : await detailClient.read("getActivityStreams", { id: key2, types: streamTypes, includeDefaults: false });
      return record({ activityId: key2, response: response.data }, key2);
    } catch (error) {
      if (!(error instanceof CloudError) || error.upstreamStatus !== 404) throw error;
      if (["activity-intervals", "activity-streams"].includes(metric)) {
        try {
          await client.read("getActivity", { id: key2, intervals: false });
          return record({ activityId: key2, availability: "unavailable", response: null }, key2);
        } catch (parent) {
          if (!(parent instanceof CloudError) || parent.upstreamStatus !== 404) throw parent;
        }
      }
      return { id: key2, deleted: true };
    }
  }
  const provider = {
    id: providerId,
    environment: "production",
    origins: [origin],
    authKinds: [kind],
    metrics,
    maxConcurrency: 1,
    // Conservative local sliding budgets, below the documented minimum app/personal limits and per-IP cap.
    rate: options.rate ?? { app: [{ limit: 120, windowMs: 6e4 }, { limit: 2e3, windowMs: 9e5 }, { limit: 4e3, windowMs: day }], minRequestSpacingMs: 150 },
    async verify(ctx) {
      await validate(ctx.credential);
      const row = object((await api(ctx).read("getAthlete", {})).data), subject = id(row.id);
      if (ctx.target.providerUserId !== void 0 && subject !== ctx.target.providerUserId) throw new CloudError("forbidden");
      if (oauth && id(object(object(ctx.credential.providerData).athlete).id) !== subject) throw new CloudError("forbidden");
      return { providerUserId: subject, scopes: [...ctx.credential.scopes] };
    },
    async fetchPage(ctx) {
      await validate(ctx.credential);
      if (!Object.hasOwn(metrics, ctx.metric)) throw new CloudError("invalid-input");
      const subject = id(ctx.target.providerUserId), client = api(ctx);
      if (ctx.notification) return { records: [await exact(ctx, ctx.metric, ctx.metric === "wellness" ? localDate(ctx.notification.objectId, true) : id(ctx.notification.objectId))], cursor: ctx.cursor, hasMore: false };
      if (Object.hasOwn(snapshots, ctx.metric)) {
        const response2 = await client.read(snapshots[ctx.metric].op, {});
        return { records: [await record(response2.data, subject)], cursor: null, hasMore: false };
      }
      function fresh(lastCompletedStartMs = 0, lastFullMs = 0) {
        const full = lastFullMs === 0 || ctx.nowMs - lastFullMs >= fullEvery, earliest = historyStart ?? dateAt(ctx.nowMs - 90 * day), start = full ? earliest : dateAt(Math.max(calendarMs(earliest), lastCompletedStartMs - overlap * day)), end = dateAt(ctx.nowMs + (ctx.metric === "calendar" ? future + 1 : 1) * day);
        return { v: 1, tag: "", subject, metric: ctx.metric, done: false, full, cycleStartMs: ctx.nowMs, lastCompletedStartMs, lastFullMs, windows: start > end ? [] : [{ from: start, to: end }], pending: [], windowsRead: 0 };
      }
      let cursor;
      if (ctx.cursor === null) cursor = fresh();
      else {
        const saved = object(ctx.cursor);
        if (saved.v !== 1 || saved.tag !== await tag || saved.subject !== subject || saved.metric !== ctx.metric || typeof saved.done !== "boolean" || typeof saved.full !== "boolean" || !Array.isArray(saved.windows) || saved.windows.length > 128 || !Array.isArray(saved.pending) || saved.pending.length > size) throw new CloudError("protocol");
        integer(saved.cycleStartMs, 0, ctx.nowMs);
        integer(saved.lastCompletedStartMs, 0, ctx.nowMs);
        integer(saved.lastFullMs, 0, ctx.nowMs);
        integer(saved.windowsRead, 0, maxWindows);
        for (const w of saved.windows) {
          const win = object(w);
          if (localDate(win.from) > localDate(win.to)) throw new CloudError("protocol");
        }
        for (const k of saved.pending) id(k);
        cursor = structuredClone(saved);
        if (cursor.done) cursor = fresh(cursor.lastCompletedStartMs, cursor.lastFullMs);
      }
      cursor.tag = await tag;
      const finish = () => {
        cursor.done = !cursor.windows.length && !cursor.pending.length;
        if (cursor.done) {
          cursor.lastCompletedStartMs = cursor.cycleStartMs;
          if (cursor.full) cursor.lastFullMs = ctx.nowMs;
        }
      };
      if (cursor.pending.length) {
        const key2 = cursor.pending[0], value = await exact(ctx, ctx.metric, key2);
        cursor.pending.shift();
        finish();
        return { records: [value], cursor, hasMore: !cursor.done };
      }
      if (!cursor.windows.length) {
        finish();
        return { records: [], cursor, hasMore: false };
      }
      if (cursor.windowsRead >= maxWindows) throw new CloudError("capacity");
      let window = cursor.windows[0], from = calendarMs(window.from), to = calendarMs(window.to);
      if (window.from.length === 10 && to - from >= windowDays * day) {
        const end = from + (windowDays - 1) * day;
        cursor.windows.splice(0, 1, { from: window.from, to: dateAt(end) }, { from: dateAt(end + day), to: window.to });
        window = cursor.windows[0];
        from = calendarMs(window.from);
        to = calendarMs(window.to);
      }
      const operation = ctx.metric === "wellness" ? "listWellnessRecords" : ctx.metric === "calendar" ? "listEvents" : "listActivities";
      const input = { oldest: operation === "listActivities" && window.from.length === 10 ? window.from + "T00:00:00" : window.from, newest: operation === "listActivities" && window.to.length === 10 ? dateAt(to + day) + "T00:00:00" : window.to, ...ctx.metric === "wellness" ? {} : { limit: size + 1 }, ...ctx.metric === "calendar" ? { resolve: false } : {} };
      const response = await client.read(operation, input), rows = response.data;
      if (!Array.isArray(rows)) throw new CloudError("protocol");
      cursor.windowsRead++;
      if (rows.length > size) {
        if (window.from.length === 10 && to > from) {
          const middle = from + Math.floor((to - from) / day / 2) * day;
          cursor.windows.splice(0, 1, { from: window.from, to: dateAt(middle) }, { from: dateAt(middle + day), to: window.to });
        } else if (ctx.metric !== "calendar" && ctx.metric !== "wellness") {
          const lo = window.from.length === 10 ? from : calendarMs(window.from), hi = window.to.length === 10 ? to + day : calendarMs(window.to);
          if (hi - lo <= 1e3) throw new CloudError("capacity");
          const middle = lo + Math.floor((hi - lo) / 2e3) * 1e3;
          cursor.windows.splice(0, 1, { from: localAt(lo), to: localAt(middle) }, { from: localAt(middle), to: localAt(hi) });
        } else throw new CloudError("capacity");
        if (cursor.windows.length > 128) throw new CloudError("capacity");
        return { records: [], cursor, hasMore: true };
      }
      cursor.windows.shift();
      const records = [], keys = /* @__PURE__ */ new Set();
      for (const raw of rows) {
        const row = object(raw), key2 = ctx.metric === "wellness" ? localDate(row.id, true) : id(row.id);
        if (keys.has(key2)) throw new CloudError("protocol");
        keys.add(key2);
        const rawLocal = row.start_date_local;
        if (typeof rawLocal === "string" && !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?$/.test(rawLocal)) throw new CloudError("protocol");
        const local = ctx.metric === "wellness" ? key2 : typeof rawLocal === "string" ? localDate(rawLocal.slice(0, 19)) : void 0;
        if (local !== void 0 && (operation === "listActivities" ? Date.parse(String(rawLocal) + "Z") < calendarMs(input.oldest) || Date.parse(String(rawLocal) + "Z") > calendarMs(input.newest) : local.slice(0, window.from.length) < window.from || local.slice(0, window.to.length) > window.to)) throw new CloudError("protocol");
        if (ctx.metric.startsWith("activity-")) {
          if (row.source === "STRAVA" || row.icu_athlete_id === void 0) records.push(await record({ activityId: key2, availability: "restricted-or-incomplete", response: row }, key2));
          else cursor.pending.push(key2);
        } else records.push(await record(row, key2));
      }
      finish();
      return { records, cursor, hasMore: !cursor.done };
    }
  };
  if (oauth) return { ...provider, oauth: { authorizationUrl: origin + "/oauth/authorize", clientId: oauth.clientId, redirectUri: oauth.redirectUri, scopes: requested, scopeSeparator: ",", pkce: "S256" }, async exchangeCode(ctx) {
    if (ctx.redirectUri !== oauth.redirectUri || !ctx.verifier || ctx.requestedScopes.some((s) => !requested.includes(s))) throw new CloudError("forbidden");
    const c = await createIntervalsOAuthClient(oauth).exchange({ request: ctx.request, code: ctx.code, verifier: ctx.verifier, requestedScopes: ctx.requestedScopes }), athlete = object(object(c.providerData).athlete), binding = hex(new Uint8Array(await crypto.subtle.sign("HMAC", await key, message(c, athlete))));
    return { ...c, providerData: { athlete, binding } };
  } };
  return provider;
}
async function parseIntervalsWebhookHints(body, options) {
  if (!(body instanceof Uint8Array) || body.length > 65536) throw new CloudError("capacity");
  let raw;
  try {
    raw = object(parseCloudJson(new TextDecoder("utf-8", { fatal: true }).decode(body), "lossless-integers"));
  } catch {
    throw new CloudError("protocol");
  }
  const digest = (v) => crypto.subtle.digest("SHA-256", encoder.encode(v)), expected = new Uint8Array(await digest(secret(options.secret))), actual = new Uint8Array(await digest(secret(raw.secret)));
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= expected[i] ^ actual[i];
  if (difference) throw new CloudError("forbidden");
  integer(options.nowMs);
  const age = integer(options.maxAgeMs ?? 15 * 6e4, 6e4, day);
  if (!Array.isArray(raw.events) || raw.events.length > 100) throw new CloudError("capacity");
  return raw.events.map((value) => {
    const event = object(value), stamp = text(event.timestamp, 64), time = Date.parse(stamp);
    if (!/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(stamp) || !Number.isFinite(time) || time > options.nowMs + 6e4 || time < options.nowMs - age) throw new CloudError("forbidden");
    const type = text(event.type, 128);
    if (!/^[A-Z_]+$/.test(type)) throw new CloudError("protocol");
    const ids = /* @__PURE__ */ new Set();
    if (event.activity && typeof event.activity === "object" && !Array.isArray(event.activity) && event.activity.id !== void 0) ids.add(id(event.activity.id));
    for (const name of ["events", "deleted_events"]) if (Array.isArray(event[name])) {
      if (event[name].length > 100) throw new CloudError("capacity");
      for (const row of event[name]) ids.add(id(row && typeof row === "object" && !Array.isArray(row) ? row.id : row));
    }
    return { claimedProviderUserId: id(event.athlete_id), type, timestamp: stamp, objectIds: [...ids], authentication: "body-shared-secret", authoritative: false };
  });
}
export {
  createIntervalsDataClient,
  createIntervalsFileClient,
  createIntervalsOAuthClient,
  createIntervalsProvider,
  intervalsReadScopes,
  intervalsRedactedKeys,
  intervalsRoutes,
  parseIntervalsRateHeaders,
  parseIntervalsWebhookHints,
  revokeIntervalsAccess
};
