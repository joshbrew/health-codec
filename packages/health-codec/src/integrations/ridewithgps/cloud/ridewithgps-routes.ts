// Fixed route facts independently audited against the official Ride with GPS schema, 2026-10-21.
function freeze<T>(v:T):T{if(v&&typeof v==='object'){for(const c of Object.values(v))freeze(c);Object.freeze(v);}return v;}
export const rideWithGpsRoutes=freeze({
  "getCurrentUser": {
    "path": "/api/v1/users/current.json",
    "root": "user",
    "kind": "json",
    "organization": false,
    "parameters": {}
  },
  "listCollections": {
    "path": "/api/v1/collections.json",
    "root": "collections",
    "kind": "json",
    "organization": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      },
      "name": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "visibility": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "public",
          "followers_only",
          "mutual_followers_only",
          "private",
          "members_only",
          "managers_only"
        ]
      }
    }
  },
  "getCollection": {
    "path": "/api/v1/collections/{id}.json",
    "root": "collection",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getPinnedCollection": {
    "path": "/api/v1/collections/pinned.json",
    "root": "collection",
    "kind": "json",
    "organization": false,
    "parameters": {}
  },
  "listEvents": {
    "path": "/api/v1/events.json",
    "root": "events",
    "kind": "json",
    "organization": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      },
      "name": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "visibility": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "public",
          "followers_only",
          "mutual_followers_only",
          "private",
          "members_only",
          "managers_only"
        ]
      },
      "archived": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "true",
          "false"
        ]
      }
    }
  },
  "getEvent": {
    "path": "/api/v1/events/{id}.json",
    "root": "event",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "listExperienceGuidePages": {
    "path": "/api/v1/experiences/{experience_id}/guide_pages.json",
    "root": "guide_pages",
    "kind": "json",
    "organization": true,
    "parameters": {
      "experience_id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "getExperienceGuidePage": {
    "path": "/api/v1/experiences/{experience_id}/guide_pages/{id}.json",
    "root": "guide_page",
    "kind": "json",
    "organization": true,
    "parameters": {
      "experience_id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "listExperiencePackages": {
    "path": "/api/v1/experiences/{experience_id}/packages.json",
    "root": "packages",
    "kind": "json",
    "organization": true,
    "parameters": {
      "experience_id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      }
    }
  },
  "getExperiencePackage": {
    "path": "/api/v1/experiences/{experience_id}/packages/{id}.json",
    "root": "package",
    "kind": "json",
    "organization": true,
    "parameters": {
      "experience_id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "listExperiences": {
    "path": "/api/v1/experiences.json",
    "root": "experiences",
    "kind": "json",
    "organization": true,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      },
      "name": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "archived": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "true",
          "false"
        ]
      }
    }
  },
  "getExperience": {
    "path": "/api/v1/experiences/{id}.json",
    "root": "experience",
    "kind": "json",
    "organization": true,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "listPointsOfInterest": {
    "path": "/api/v1/points_of_interest.json",
    "root": "points_of_interest",
    "kind": "json",
    "organization": true,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      }
    }
  },
  "getPointOfInterest": {
    "path": "/api/v1/points_of_interest/{id}.json",
    "root": "point_of_interest",
    "kind": "json",
    "organization": true,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "listRoutes": {
    "path": "/api/v1/routes.json",
    "root": "routes",
    "kind": "json",
    "organization": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      },
      "name": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "visibility": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "public",
          "followers_only",
          "mutual_followers_only",
          "private",
          "members_only",
          "managers_only"
        ]
      },
      "distance_min": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "distance_max": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "elevation_gain_min": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "elevation_gain_max": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "archived": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "true",
          "false"
        ]
      }
    }
  },
  "getRoute": {
    "path": "/api/v1/routes/{id}.json",
    "root": "route",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getRoutePolyline": {
    "path": "/api/v1/routes/{id}/polyline.json",
    "root": "polyline",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "downloadRoute": {
    "path": "/api/v1/routes/{id}.{format}",
    "root": null,
    "kind": "bytes",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "format": {
        "location": "path",
        "type": "string",
        "required": true,
        "values": [
          "gpx",
          "tcx",
          "fit",
          "kml"
        ]
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getSyncInfo": {
    "path": "/api/v1/sync.json",
    "root": "items",
    "kind": "json",
    "organization": false,
    "parameters": {
      "since": {
        "location": "query",
        "type": "string",
        "required": true
      },
      "assets": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "routes",
          "trips",
          "routes,trips"
        ]
      }
    }
  },
  "getTask": {
    "path": "/api/v1/tasks/{id}.json",
    "root": "task",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      }
    }
  },
  "listTrips": {
    "path": "/api/v1/trips.json",
    "root": "trips",
    "kind": "json",
    "organization": false,
    "parameters": {
      "page": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 1
      },
      "page_size": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 20,
        "maximum": 200
      },
      "name": {
        "location": "query",
        "type": "string",
        "required": false
      },
      "visibility": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "public",
          "followers_only",
          "mutual_followers_only",
          "private",
          "members_only",
          "managers_only"
        ]
      },
      "distance_min": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "distance_max": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "elevation_gain_min": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "elevation_gain_max": {
        "location": "query",
        "type": "integer",
        "required": false,
        "minimum": 0
      },
      "stationary": {
        "location": "query",
        "type": "string",
        "required": false,
        "values": [
          "true",
          "false"
        ]
      }
    }
  },
  "getTrip": {
    "path": "/api/v1/trips/{id}.json",
    "root": "trip",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "getTripPolyline": {
    "path": "/api/v1/trips/{id}/polyline.json",
    "root": "polyline",
    "kind": "json",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  },
  "downloadTrip": {
    "path": "/api/v1/trips/{id}.{format}",
    "root": null,
    "kind": "bytes",
    "organization": false,
    "parameters": {
      "id": {
        "location": "path",
        "type": "integer",
        "required": true
      },
      "format": {
        "location": "path",
        "type": "string",
        "required": true,
        "values": [
          "gpx",
          "tcx",
          "fit",
          "kml"
        ]
      },
      "privacy_code": {
        "location": "query",
        "type": "string",
        "required": false
      }
    }
  }
} as const);
export interface RideWithGpsParameters {
 readonly getCurrentUser:{};
 readonly listCollections:{readonly "page"?:string|number;readonly "page_size"?:string|number;readonly "name"?:string;readonly "visibility"?:"public"|"followers_only"|"mutual_followers_only"|"private"|"members_only"|"managers_only"};
 readonly getCollection:{readonly "id":string|number;readonly "privacy_code"?:string};
 readonly getPinnedCollection:{};
 readonly listEvents:{readonly "page"?:string|number;readonly "page_size"?:string|number;readonly "name"?:string;readonly "visibility"?:"public"|"followers_only"|"mutual_followers_only"|"private"|"members_only"|"managers_only";readonly "archived"?:"true"|"false"};
 readonly getEvent:{readonly "id":string|number;readonly "privacy_code"?:string};
 readonly listExperienceGuidePages:{readonly "experience_id":string|number};
 readonly getExperienceGuidePage:{readonly "experience_id":string|number;readonly "id":string|number};
 readonly listExperiencePackages:{readonly "experience_id":string|number;readonly "page"?:string|number;readonly "page_size"?:string|number};
 readonly getExperiencePackage:{readonly "experience_id":string|number;readonly "id":string|number};
 readonly listExperiences:{readonly "page"?:string|number;readonly "page_size"?:string|number;readonly "name"?:string;readonly "archived"?:"true"|"false"};
 readonly getExperience:{readonly "id":string|number};
 readonly listPointsOfInterest:{readonly "page"?:string|number;readonly "page_size"?:string|number};
 readonly getPointOfInterest:{readonly "id":string|number};
 readonly listRoutes:{readonly "page"?:string|number;readonly "page_size"?:string|number;readonly "name"?:string;readonly "visibility"?:"public"|"followers_only"|"mutual_followers_only"|"private"|"members_only"|"managers_only";readonly "distance_min"?:string|number;readonly "distance_max"?:string|number;readonly "elevation_gain_min"?:string|number;readonly "elevation_gain_max"?:string|number;readonly "archived"?:"true"|"false"};
 readonly getRoute:{readonly "id":string|number;readonly "privacy_code"?:string};
 readonly getRoutePolyline:{readonly "id":string|number;readonly "privacy_code"?:string};
 readonly downloadRoute:{readonly "id":string|number;readonly "format":"gpx"|"tcx"|"fit"|"kml";readonly "privacy_code"?:string};
 readonly getSyncInfo:{readonly "since":string;readonly "assets"?:"routes"|"trips"|"routes,trips"};
 readonly getTask:{readonly "id":string|number};
 readonly listTrips:{readonly "page"?:string|number;readonly "page_size"?:string|number;readonly "name"?:string;readonly "visibility"?:"public"|"followers_only"|"mutual_followers_only"|"private"|"members_only"|"managers_only";readonly "distance_min"?:string|number;readonly "distance_max"?:string|number;readonly "elevation_gain_min"?:string|number;readonly "elevation_gain_max"?:string|number;readonly "stationary"?:"true"|"false"};
 readonly getTrip:{readonly "id":string|number;readonly "privacy_code"?:string};
 readonly getTripPolyline:{readonly "id":string|number;readonly "privacy_code"?:string};
 readonly downloadTrip:{readonly "id":string|number;readonly "format":"gpx"|"tcx"|"fit"|"kml";readonly "privacy_code"?:string};
}
export type RideWithGpsOperation=keyof RideWithGpsParameters;
