/** Expected wire models generated from the previously audited primary schema.

 * Unknown fields remain unknown; integer tokens outside the safe range may be decimal strings.

 * Types document expected shapes; runtime parsers still enforce their own envelope/identity/size guards.

 * @see https://github.com/TrainingPeaks/PartnersAPI/wiki

 */
/** Native schema API_Endpoints. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireAPI_Endpoints = {
    readonly [field: string]: unknown;
};
/** Native schema API_Response_Codes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireAPI_Response_Codes = {
    readonly [field: string]: unknown;
};
/** Native schema Athlete_Delete_Nutrition. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireAthlete_Delete_Nutrition = {
    readonly [field: string]: unknown;
};
/** Native schema Athlete_Get_Availability. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireAthlete_Get_Availability = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "LimitedAvailability"?: (boolean) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "PersonId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartDate"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "EndDate"?: (string) | null;
    /** May be null. */
    readonly "Type"?: (number) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "Reason"?: (string) | null;
    /** May be null. */
    readonly "AvailableSportTypes"?: (readonly (unknown)[]) | null;
};
/** Native schema Athlete_Get_Nutrition. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireAthlete_Get_Nutrition = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "NutritionId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "NutritionDate"?: (string) | null;
    /** May be null. */
    readonly "Calories"?: (number) | null;
    /** May be null. */
    readonly "Carbohydrates"?: (number) | null;
    /** May be null. */
    readonly "Fat"?: (number) | null;
    /** May be null. */
    readonly "Protein"?: (number) | null;
};
/** Native schema Athlete_Get_Profile. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireAthlete_Get_Profile = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FirstName"?: (string) | null;
    /** May be null. */
    readonly "LastName"?: (string) | null;
    /** May be null. */
    readonly "Email"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeZone"?: (string) | null;
    /** May be null. */
    readonly "BirthMonth"?: (string) | null;
    /** May be null. */
    readonly "Sex"?: (string) | null;
    /** May be null. */
    readonly "CoachedBy"?: (number) | null;
    /** May be null. */
    readonly "Weight"?: (number) | null;
    /** May be null. */
    readonly "IsPremium"?: (boolean) | null;
    /** May be null. */
    readonly "PreferredUnits"?: (string) | null;
};
/** Native schema Athlete_Get_Zones_by_Type. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireAthlete_Get_Zones_by_Type = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "SpeedZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Swim"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Run"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
};
/** Native schema Athlete_Get_Zones. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireAthlete_Get_Zones = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "HeartRateZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "MaximumHeartRate"?: (number) | null;
            /** May be null. */
            readonly "RestingHeartRate"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "SpeedZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Swim"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Run"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "PowerZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
};
/** Native schema Athlete_Post_Nutrition. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireAthlete_Post_Nutrition = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "NutritionDate"?: (string) | null;
    /** May be null. */
    readonly "Calories"?: (number) | null;
    /** May be null. */
    readonly "Carbohydrates"?: (number) | null;
    /** May be null. */
    readonly "Fat"?: (number) | null;
    /** May be null. */
    readonly "Protein"?: (number) | null;
    /** May be null. */
    readonly "NutritionId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
};
/** Native schema Athlete_Put_Nutrition. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireAthlete_Put_Nutrition = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "NutritionDate"?: (string) | null;
    /** May be null. */
    readonly "Calories"?: (number) | null;
    /** May be null. */
    readonly "Carbohydrates"?: (number) | null;
    /** May be null. */
    readonly "Fat"?: (number) | null;
    /** May be null. */
    readonly "Protein"?: (number) | null;
    /** May be null. */
    readonly "NutritionId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
};
/** Native schema Coach_Get_Assistant_Athletes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireCoach_Get_Assistant_Athletes = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FirstName"?: (string) | null;
    /** May be null. */
    readonly "LastName"?: (string) | null;
    /** May be null. */
    readonly "Email"?: (string) | null;
    /** May be null. */
    readonly "CoachedBy"?: (number) | null;
})[];
/** Native schema Coach_Get_Assistant. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireCoach_Get_Assistant = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FirstName"?: (string) | null;
    /** May be null. */
    readonly "LastName"?: (string) | null;
})[];
/** Native schema Coach_Get_Assistants. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireCoach_Get_Assistants = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FirstName"?: (string) | null;
    /** May be null. */
    readonly "LastName"?: (string) | null;
})[];
/** Native schema Coach_Get_Athlete_Zones_by_Type. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireCoach_Get_Athlete_Zones_by_Type = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "SpeedZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Swim"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Run"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
};
/** Native schema Coach_Get_Athlete_Zones. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireCoach_Get_Athlete_Zones = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "HeartRateZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "MaximumHeartRate"?: (number) | null;
            /** May be null. */
            readonly "RestingHeartRate"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "SpeedZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Swim"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Run"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "PowerZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
};
/** Native schema Coach_Get_Athletes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireCoach_Get_Athletes = {
    readonly [field: string]: unknown;
};
/** Native schema Coach_Get_Profile. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireCoach_Get_Profile = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "CoachId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FirstName"?: (string) | null;
    /** May be null. */
    readonly "LastName"?: (string) | null;
};
/** Native schema Contact_API_Partnerships_Team. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireContact_API_Partnerships_Team = {
    readonly [field: string]: unknown;
};
/** Native schema Event_Create. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireEvent_Create = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "EventDate"?: (string) | null;
    /** May be null. */
    readonly "EventType"?: (string) | null;
    /** May be null. */
    readonly "Name"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
};
/** Native schema Event_Get_By_Date. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireEvent_Get_By_Date = {
    readonly [field: string]: unknown;
};
/** Native schema Event_Get_Next. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireEvent_Get_Next = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "EventDate"?: (string) | null;
    /** May be null. */
    readonly "EventType"?: (string) | null;
    /** May be null. */
    readonly "Name"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "WorkoutIds"?: (readonly (number)[]) | null;
    /** May be null. */
    readonly "Goals"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "GoalType"?: (string) | null;
        /** May be null. */
        readonly "Value"?: ((number | boolean)) | null;
        /** May be null. */
        readonly "Unit"?: (string) | null;
    })[]) | null;
};
/** Native schema Event_Object. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireEvent_Object = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "EventDate"?: (string) | null;
    /** May be null. */
    readonly "EventType"?: (string) | null;
    /** May be null. */
    readonly "Name"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "GoalType"?: (string) | null;
    /** May be null. */
    readonly "Unit"?: (string) | null;
};
/** Native schema File_Upload_Asynchronous. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireFile_Upload_Asynchronous = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Completed"?: (boolean) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "Status"?: (string) | null;
};
/** Native schema File_Upload_Synchronous. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireFile_Upload_Synchronous = {
    readonly [field: string]: unknown;
};
/** Native schema File_Upload. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireFile_Upload = {
    readonly [field: string]: unknown;
};
/** Native schema Frequently_Asked_Questions. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireFrequently_Asked_Questions = {
    readonly [field: string]: unknown;
};
/** Native schema Home. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireHome = {
    readonly [field: string]: unknown;
};
/** Native schema Image_Assets. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireImage_Assets = {
    readonly [field: string]: unknown;
};
/** Native schema Info_Version. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireInfo_Version = {
    readonly [field: string]: unknown;
};
/** Native schema Maintenance_and_Outages. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireMaintenance_and_Outages = {
    readonly [field: string]: unknown;
};
/** Native schema Metrics_Create. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireMetrics_Create = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "DateTime"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeZoneId"?: (string) | null;
    /** May be null. */
    readonly "UploadClient"?: (string) | null;
    /** May be null. */
    readonly "HRV"?: (number) | null;
    /** May be null. */
    readonly "WeightInKilograms"?: (number) | null;
    /** May be null. */
    readonly "Steps"?: (number) | null;
    /** May be null. */
    readonly "Stress"?: (string) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "SleepQuality"?: (string) | null;
};
/** Native schema Metrics_Get_Athlete_Metrics. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireMetrics_Get_Athlete_Metrics = {
    readonly [field: string]: unknown;
};
/** Native schema Metrics_Get_By_Date_Range. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireMetrics_Get_By_Date_Range = {
    readonly [field: string]: unknown;
};
/** Native schema Metrics_Get. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireMetrics_Get = {
    readonly [field: string]: unknown;
};
/** Native schema Metrics_Object. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireMetrics_Object = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "MetricId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "DateTime"?: (string) | null;
    /** May be null. */
    readonly "UploadClient"?: (string) | null;
    /** May be null. */
    readonly "Appetite"?: (string) | null;
    /** May be null. */
    readonly "BloodGlucose"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "BMI"?: (number) | null;
    /** May be null. */
    readonly "BMR"?: (number) | null;
    /** May be null. */
    readonly "Diastolic"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Fatigue"?: (string) | null;
    /** May be null. */
    readonly "HRV"?: (number) | null;
    /** May be null. */
    readonly "HydrationLevel"?: (string) | null;
    /** May be null. */
    readonly "Injury"?: (string) | null;
    /** May be null. */
    readonly "InsulinUnits"?: (number) | null;
    /** May be null. */
    readonly "InsulinType"?: (string) | null;
    /** May be null. */
    readonly "Menstruation"?: (string) | null;
    /** May be null. */
    readonly "Mood"?: (string) | null;
    /** May be null. */
    readonly "Motivation"?: (string) | null;
    /** May be null. */
    readonly "MuscleMass"?: (number) | null;
    /** May be null. */
    readonly "Notes"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "NumberTimesWoken"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "OverallFeeling"?: (string) | null;
    /** Documented units/context: percent. May be null. */
    readonly "PercentFat"?: (number) | null;
    /** Documented units/context: bpm. May be null. */
    readonly "Pulse"?: (number | `${bigint}`) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "RestwiseScore"?: (string) | null;
    /** May be null. */
    readonly "RMR"?: (number) | null;
    /** May be null. */
    readonly "Sickness"?: (string) | null;
    /** May be null. */
    readonly "SkinFold"?: (number) | null;
    /** May be null. */
    readonly "SleepElevationInMeters"?: (number) | null;
    /** Documented units/context: hour. May be null. */
    readonly "SleepHours"?: (number) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "SleepQuality"?: (string) | null;
    /** May be null. */
    readonly "Soreness"?: (string) | null;
    /** Documented units/context: percent. May be null. */
    readonly "SPO2"?: (number) | null;
    /** May be null. */
    readonly "Steps"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Stress"?: (string) | null;
    /** May be null. */
    readonly "Systolic"?: (number | `${bigint}`) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInDeepSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInLightSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInRemSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimeAwake"?: (number) | null;
    /** May be null. */
    readonly "UrineColor"?: (string) | null;
    /** May be null. */
    readonly "WaterConsumption"?: (number) | null;
    /** Documented units/context: percent. May be null. */
    readonly "WaterPercent"?: (number) | null;
    /** May be null. */
    readonly "WeightInKilograms"?: (number) | null;
    /** May be null. */
    readonly "YesterdaysTraining"?: (string) | null;
};
/** Native schema OAuth. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireOAuth = {
    readonly [field: string]: unknown;
};
/** Native schema Planned_Workouts_Get. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWirePlanned_Workouts_Get = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "AthleteId"?: (string) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** May be null. */
    readonly "WorkoutDay"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimePlanned"?: (string) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
    /** May be null. */
    readonly "Structure"?: (string) | null;
};
/** Native schema Post_Workout_Comment_Create. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWirePost_Workout_Comment_Create = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Value"?: (string) | null;
};
/** Native schema Pre_Production_Validation. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWirePre_Production_Validation = {
    readonly [field: string]: unknown;
};
/** Native schema Premium_vs_Basic_Athlete. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWirePremium_vs_Basic_Athlete = {
    readonly [field: string]: unknown;
};
/** Native schema Routes_Get. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireRoutes_Get = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FileHash"?: (string) | null;
    /** May be null. */
    readonly "IsDefault"?: (boolean) | null;
    /** May be null. */
    readonly "WarningMessage"?: (unknown) | null;
    /** May be null. */
    readonly "OwnerPersonId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Name"?: (string) | null;
    /** May be null. */
    readonly "FileName"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "ApplyCorrections"?: (boolean) | null;
})[];
/** Native schema Routes_Object. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireRoutes_Object = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "FileHash"?: (string) | null;
    /** May be null. */
    readonly "IsDefault"?: (boolean) | null;
    /** May be null. */
    readonly "WarningMessage"?: (string) | null;
    /** May be null. */
    readonly "OwnerPersonId"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Name"?: (string) | null;
    /** May be null. */
    readonly "FileName"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "ApplyCorrections"?: (boolean) | null;
})[];
/** Native schema Routes_Post. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireRoutes_Post = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Name"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "FileName"?: (string) | null;
    /** May be null. */
    readonly "FileData"?: (string) | null;
    /** May be null. */
    readonly "OwnerPersonId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "WarningMessage"?: (unknown) | null;
};
/** Native schema Strength_Workouts_Get. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireStrength_Workouts_Get = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "PrescribedDate"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "PrescribedStartTime"?: (unknown) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartDateTime"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "CompletedDateTime"?: (string) | null;
    /** May be null. */
    readonly "CalendarId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** May be null. */
    readonly "Instructions"?: (string) | null;
    /** May be null. */
    readonly "PrescribedDurationInSeconds"?: (unknown) | null;
    /** May be null. */
    readonly "ExecutedDurationInSeconds"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "LastUpdatedAt"?: (string) | null;
    /** May be null. */
    readonly "Rpe"?: (unknown) | null;
    /** May be null. */
    readonly "Feel"?: (unknown) | null;
    /** May be null. */
    readonly "Blocks"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Title"?: (string) | null;
        /** May be null. */
        readonly "BlockType"?: (string) | null;
        /** May be null. */
        readonly "Prescriptions"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "exercise"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "title"?: (string) | null;
                /** May be null. */
                readonly "videoUrl"?: (string) | null;
                /** May be null. */
                readonly "instructions"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "sets"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "parameterValues"?: (readonly ({
                    readonly [field: string]: unknown;
                    /** May be null. */
                    readonly "parameter"?: (string) | null;
                    /** May be null. */
                    readonly "prescribedValue"?: (string) | null;
                    /** May be null. */
                    readonly "executedValue"?: (string) | null;
                })[]) | null;
                /** May be null. */
                readonly "isComplete"?: (boolean) | null;
            })[]) | null;
            /** May be null. */
            readonly "compliancePercent"?: (number) | null;
        })[]) | null;
        /** May be null. */
        readonly "isComplete"?: (boolean) | null;
        /** May be null. */
        readonly "compliancePercent"?: (number) | null;
    })[]) | null;
    /** May be null. */
    readonly "IsComplete"?: (boolean) | null;
    /** May be null. */
    readonly "CompliancePercent"?: (number) | null;
})[];
/** Native schema Strength_Workouts_Object. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireStrength_Workouts_Object = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: ((string | number | `${bigint}`)) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "PrescribedDate"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "PrescribedStartTime"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartDateTime"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "CompletedDateTime"?: (string) | null;
    /** May be null. */
    readonly "CalendarId"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** May be null. */
    readonly "Instructions"?: (string) | null;
    /** May be null. */
    readonly "PrescribedDurationInSeconds"?: (unknown) | null;
    /** May be null. */
    readonly "ExecutedDurationInSeconds"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "LastUpdatedAt"?: (string) | null;
    /** May be null. */
    readonly "Rpe"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Feel"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Blocks"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Title"?: (string) | null;
        /** May be null. */
        readonly "BlockType"?: (string) | null;
        /** May be null. */
        readonly "Prescriptions"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "exercise"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "title"?: (string) | null;
                /** May be null. */
                readonly "videoUrl"?: (string) | null;
                /** May be null. */
                readonly "instructions"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "sets"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "parameterValues"?: (readonly ({
                    readonly [field: string]: unknown;
                    /** May be null. */
                    readonly "parameter"?: (string) | null;
                    /** May be null. */
                    readonly "prescribedValue"?: (string) | null;
                    /** May be null. */
                    readonly "executedValue"?: (string) | null;
                })[]) | null;
                /** May be null. */
                readonly "isComplete"?: (boolean) | null;
            })[]) | null;
            /** May be null. */
            readonly "compliancePercent"?: (number) | null;
        })[]) | null;
        /** May be null. */
        readonly "isComplete"?: (boolean) | null;
        /** May be null. */
        readonly "compliancePercent"?: (number) | null;
    })[]) | null;
    /** May be null. */
    readonly "IsComplete"?: (boolean) | null;
    /** May be null. */
    readonly "CompliancePercent"?: (number) | null;
    /** May be null. */
    readonly "BlockType"?: (string) | null;
    /** May be null. */
    readonly "VideoUrl"?: (string) | null;
    /** May be null. */
    readonly "Parameter"?: (string) | null;
    /** May be null. */
    readonly "PrescribedValue"?: (string) | null;
    /** May be null. */
    readonly "ExecutedValue"?: (string) | null;
};
/** Native schema Uploaded_Workout_File_Data. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireUploaded_Workout_File_Data = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "UploadClient"?: (string) | null;
    /** May be null. */
    readonly "Filename"?: (string) | null;
    /** May be null. */
    readonly "Data"?: (string) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** May be null. */
    readonly "Comment"?: (string) | null;
    /** May be null. */
    readonly "Type"?: (string) | null;
    /** May be null. */
    readonly "WorkoutDay"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
};
/** Native schema v2_Metrics_Create. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWirev2_Metrics_Create = {
    readonly [field: string]: unknown;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "DateTime"?: (string) | null;
    /** May be null. */
    readonly "UploadClient"?: (string) | null;
    /** May be null. */
    readonly "HRV"?: (number) | null;
    /** May be null. */
    readonly "WeightInKilograms"?: (number) | null;
    /** May be null. */
    readonly "Steps"?: (number) | null;
    /** May be null. */
    readonly "Stress"?: (string) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "SleepQuality"?: (string) | null;
};
/** Native schema v2_Metrics_Get_Athlete_Metrics. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWirev2_Metrics_Get_Athlete_Metrics = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "MetricId"?: (string) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "DateTime"?: (string) | null;
    /** May be null. */
    readonly "UploadClient"?: (string) | null;
    /** May be null. */
    readonly "WeightInKilograms"?: (number) | null;
    /** May be null. */
    readonly "HRV"?: (number) | null;
    /** May be null. */
    readonly "Steps"?: (number) | null;
    /** May be null. */
    readonly "Stress"?: (string) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "SleepQuality"?: (string) | null;
    /** May be null. */
    readonly "SleepHours"?: (number) | null;
    /** May be null. */
    readonly "Pulse"?: (number) | null;
})[];
/** Native schema v2_Metrics_Get_By_Date_Range. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWirev2_Metrics_Get_By_Date_Range = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "MetricId"?: (string) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "DateTime"?: (string) | null;
    /** May be null. */
    readonly "UploadClient"?: (string) | null;
    /** May be null. */
    readonly "WeightInKilograms"?: (number) | null;
    /** May be null. */
    readonly "HRV"?: (number) | null;
    /** May be null. */
    readonly "Steps"?: (number) | null;
    /** May be null. */
    readonly "Stress"?: (string) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "SleepQuality"?: (string) | null;
    /** May be null. */
    readonly "SleepHours"?: (number) | null;
    /** May be null. */
    readonly "Pulse"?: (number) | null;
})[];
/** Native schema v2_Metrics_Object. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWirev2_Metrics_Object = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "MetricId"?: (string) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "DateTime"?: (string) | null;
    /** May be null. */
    readonly "UploadClient"?: (string) | null;
    /** May be null. */
    readonly "Appetite"?: (string) | null;
    /** May be null. */
    readonly "BloodGlucose"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "BMI"?: (number) | null;
    /** May be null. */
    readonly "BMR"?: (number) | null;
    /** May be null. */
    readonly "Diastolic"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Fatigue"?: (string) | null;
    /** May be null. */
    readonly "HRV"?: (number) | null;
    /** May be null. */
    readonly "HydrationLevel"?: (string) | null;
    /** May be null. */
    readonly "Injury"?: (string) | null;
    /** May be null. */
    readonly "InsulinUnits"?: (number) | null;
    /** May be null. */
    readonly "InsulinType"?: (string) | null;
    /** May be null. */
    readonly "Menstruation"?: (string) | null;
    /** May be null. */
    readonly "Mood"?: (string) | null;
    /** May be null. */
    readonly "Motivation"?: (string) | null;
    /** May be null. */
    readonly "MuscleMass"?: (number) | null;
    /** May be null. */
    readonly "Notes"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "NumberTimesWoken"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "OverallFeeling"?: (string) | null;
    /** Documented units/context: percent. May be null. */
    readonly "PercentFat"?: (number) | null;
    /** Documented units/context: bpm. May be null. */
    readonly "Pulse"?: (number | `${bigint}`) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "RestwiseScore"?: (string) | null;
    /** May be null. */
    readonly "RMR"?: (number) | null;
    /** May be null. */
    readonly "Sickness"?: (string) | null;
    /** May be null. */
    readonly "SkinFold"?: (number) | null;
    /** May be null. */
    readonly "SleepElevationInMeters"?: (number) | null;
    /** Documented units/context: hour. May be null. */
    readonly "SleepHours"?: (number) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "SleepQuality"?: (string) | null;
    /** May be null. */
    readonly "Soreness"?: (string) | null;
    /** Documented units/context: percent. May be null. */
    readonly "SPO2"?: (number) | null;
    /** May be null. */
    readonly "Steps"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Stress"?: (string) | null;
    /** May be null. */
    readonly "Systolic"?: (number | `${bigint}`) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInDeepSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInLightSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInRemSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimeAwake"?: (number) | null;
    /** May be null. */
    readonly "UrineColor"?: (string) | null;
    /** May be null. */
    readonly "WaterConsumption"?: (number) | null;
    /** Documented units/context: percent. May be null. */
    readonly "WaterPercent"?: (number) | null;
    /** May be null. */
    readonly "WeightInKilograms"?: (number) | null;
    /** May be null. */
    readonly "YesterdaysTraining"?: (string) | null;
};
/** Native schema V4_File_Upload. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireV4_File_Upload = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Completed"?: (boolean) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "Status"?: (string) | null;
    /** May be null. */
    readonly "WorkoutIds"?: (readonly (unknown)[]) | null;
    /** May be null. */
    readonly "StrengthWorkoutIds"?: (readonly (number)[]) | null;
};
/** Native schema Webhook_Create_Subscription. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWebhook_Create_Subscription = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "EventType"?: (string) | null;
    /** May be null. */
    readonly "WebhookUrl"?: (string) | null;
};
/** Native schema Webhook_Delete_Subscription. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWebhook_Delete_Subscription = {
    readonly [field: string]: unknown;
};
/** Native schema Webhook_Get_Subscriptions. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWebhook_Get_Subscriptions = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
};
/** Native schema Webhook_Update_Subscription. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWebhook_Update_Subscription = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "EventType"?: (string) | null;
    /** May be null. */
    readonly "WebhookUrl"?: (string) | null;
    /** May be null. */
    readonly "Active"?: (boolean) | null;
};
/** Native schema Workout_ID_Changes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkout_ID_Changes = {
    readonly [field: string]: unknown;
};
/** Native schema Workout_Of_The_Day_Get_File. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkout_Of_The_Day_Get_File = {
    readonly [field: string]: unknown;
};
/** Native schema Workout_Of_The_Day_Get. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkout_Of_The_Day_Get = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "DistancePlanned"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "IFPlanned"?: (unknown) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTimePlanned"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimePlanned"?: (number) | null;
    /** May be null. */
    readonly "TssPlanned"?: (number) | null;
    /** May be null. */
    readonly "WorkoutFileFormats"?: (readonly (string)[]) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
})[];
/** Native schema Workout_Of_The_Day_Structured_Workout_File. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkout_Of_The_Day_Structured_Workout_File = {
    readonly [field: string]: unknown;
};
/** Native schema Workout_Structure_Object. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkout_Structure_Object = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Structure"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "IntensityClass"?: (string) | null;
        /** May be null. */
        readonly "Name"?: (string) | null;
        /** May be null. */
        readonly "Length"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Unit"?: (string) | null;
            /** May be null. */
            readonly "Value"?: (number) | null;
        }) | null;
        /** May be null. */
        readonly "Type"?: (string) | null;
        /** May be null. */
        readonly "IntensityTarget"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Unit"?: (string) | null;
            /** May be null. */
            readonly "Value"?: (number) | null;
            /** May be null. */
            readonly "MinValue"?: (number) | null;
            /** May be null. */
            readonly "MaxValue"?: (number) | null;
        }) | null;
        /** May be null. */
        readonly "Steps"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "IntensityClass"?: (string) | null;
            /** May be null. */
            readonly "Name"?: (string) | null;
            /** May be null. */
            readonly "Length"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Unit"?: (string) | null;
                /** May be null. */
                readonly "Value"?: (number) | null;
            }) | null;
            /** May be null. */
            readonly "Type"?: (string) | null;
            /** May be null. */
            readonly "IntensityTarget"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Unit"?: (string) | null;
                /** May be null. */
                readonly "Value"?: (number) | null;
            }) | null;
            /** May be null. */
            readonly "CadenceTarget"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Unit"?: (string) | null;
                /** May be null. */
                readonly "MinValue"?: (number) | null;
                /** May be null. */
                readonly "MaxValue"?: (number) | null;
            }) | null;
        })[]) | null;
        /** May be null. */
        readonly "OpenDuration"?: (boolean) | null;
    })[]) | null;
};
/** Native schema WorkoutDay_and_StartTime_overrides. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkoutDay_and_StartTime_overrides = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "UploadClient"?: (string) | null;
    /** May be null. */
    readonly "Filename"?: (string) | null;
    /** May be null. */
    readonly "Data"?: (string) | null;
    /** May be null. */
    readonly "WorkoutDay"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
};
/** Native schema Workouts_Create. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Create = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTimePlanned"?: (string) | null;
    /** Documented units/context: minute, hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimePlanned"?: (number) | null;
    /** May be null. */
    readonly "DistancePlanned"?: (number) | null;
    /** May be null. */
    readonly "TSSPlanned"?: (number) | null;
    /** May be null. */
    readonly "IFPlanned"?: (number) | null;
    /** May be null. */
    readonly "CaloriesPlanned"?: (number) | null;
    /** Documented units/context: kilojoule. May be null. */
    readonly "EnergyPlanned"?: (number) | null;
    /** May be null. */
    readonly "ElevationGainPlanned"?: (number) | null;
    /** May be null. */
    readonly "Locked"?: (boolean) | null;
    /** May be null. */
    readonly "Hidden"?: (boolean) | null;
    /** May be null. */
    readonly "StructureDisplayUnit"?: (string) | null;
    /** May be null. */
    readonly "Tags"?: (string) | null;
};
/** Native schema Workouts_Delete_Athlete_Workouts_By_Id. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Delete_Athlete_Workouts_By_Id = {
    readonly [field: string]: unknown;
};
/** Native schema Workouts_Delete. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Delete = {
    readonly [field: string]: unknown;
};
/** Native schema Workouts_Get_Athlete_Changes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Athlete_Changes = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Deleted"?: (readonly (number)[]) | null;
    /** May be null. */
    readonly "Modified"?: (readonly ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "LastModifiedDate"?: (string) | null;
        /** May be null. */
        readonly "Id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "AthleteId"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "WorkoutType"?: (string) | null;
        /** May be null. */
        readonly "Title"?: (unknown) | null;
        /** May be null. */
        readonly "WorkoutDay"?: (string) | null;
    })[]) | null;
};
/** Native schema Workouts_Get_Athlete_Details. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Athlete_Details = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "WorkoutChannels"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Channels"?: (readonly (string)[]) | null;
        /** May be null. */
        readonly "Data"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Event"?: (string) | null;
            /** May be null. */
            readonly "MillisecondOffset"?: (number) | null;
            /** May be null. */
            readonly "Values"?: (readonly (number)[]) | null;
        })[]) | null;
    }) | null;
    /** May be null. */
    readonly "SwimStats"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "PoolLength"?: (number) | null;
        /** May be null. */
        readonly "PoolLengthUnit"?: (string) | null;
        /** May be null. */
        readonly "Lengths"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Id"?: (number | `${bigint}`) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StartTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "EndTimeMs"?: (number) | null;
            /** May be null. */
            readonly "StartDistance"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "TotalElapsedTime"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "TotalTimerTime"?: (number) | null;
            /** May be null. */
            readonly "TotalStrokes"?: (number) | null;
            /** May be null. */
            readonly "SpeedAverage"?: (number) | null;
            /** May be null. */
            readonly "StrokeCount"?: (unknown) | null;
            /** May be null. */
            readonly "CadenceAverage"?: (number) | null;
            /** May be null. */
            readonly "SwimStroke"?: (string) | null;
            /** May be null. */
            readonly "SwimLengthType"?: (string) | null;
            /** May be null. */
            readonly "Swolf"?: (number) | null;
            /** May be null. */
            readonly "HeartRateAverage"?: (number) | null;
        })[]) | null;
        /** May be null. */
        readonly "Stats"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "StartLengthIndex"?: (number) | null;
            /** May be null. */
            readonly "EndLengthIndex"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StartTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "EndTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "ElapsedTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "MovingTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StoppedTimeMs"?: (number) | null;
            /** May be null. */
            readonly "SwimStroke"?: (string) | null;
            /** May be null. */
            readonly "Distance"?: (number) | null;
            /** May be null. */
            readonly "DistanceNonDrill"?: (number) | null;
            /** May be null. */
            readonly "DistanceDrill"?: (number) | null;
            /** May be null. */
            readonly "PaceMinimum"?: (number) | null;
            /** May be null. */
            readonly "PaceMaximum"?: (number) | null;
            /** May be null. */
            readonly "PaceAverage"?: (number) | null;
            /** May be null. */
            readonly "TotalStrokes"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateMinimum"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateMaximum"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateAverage"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthMinimum"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthMaximum"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthAverage"?: (number) | null;
            /** May be null. */
            readonly "SwolfAverage"?: (number) | null;
            /** May be null. */
            readonly "DistancePerStroke"?: (number) | null;
            /** May be null. */
            readonly "HeartRateMinimum"?: (number) | null;
            /** May be null. */
            readonly "HeartRateMaximum"?: (number) | null;
            /** May be null. */
            readonly "HeartRateAverage"?: (number) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "WorkoutStats"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Name"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StartTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "EndTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "ElapsedTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StoppedTimeMs"?: (number) | null;
        /** May be null. */
        readonly "Tss"?: (number) | null;
        /** May be null. */
        readonly "TssCalculationMethod"?: (string) | null;
        /** May be null. */
        readonly "IF"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMinimum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMaximum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedMaximum"?: (number) | null;
        /** May be null. */
        readonly "SpeedMinimum"?: (number) | null;
        /** May be null. */
        readonly "NormalizedSpeed"?: (unknown) | null;
        /** May be null. */
        readonly "NormalizedPower"?: (number) | null;
        /** May be null. */
        readonly "PowerAverage"?: (number) | null;
        /** May be null. */
        readonly "PowerMaximum"?: (number) | null;
        /** May be null. */
        readonly "PowerMinimum"?: (number) | null;
        /** May be null. */
        readonly "TorqueAverage"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMaximum"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMinimum"?: (unknown) | null;
        /** May be null. */
        readonly "TempMin"?: (number) | null;
        /** May be null. */
        readonly "TempAvg"?: (number) | null;
        /** May be null. */
        readonly "TempMax"?: (number) | null;
        /** May be null. */
        readonly "CadenceAverage"?: (number) | null;
        /** May be null. */
        readonly "CadenceMaximum"?: (number) | null;
        /** May be null. */
        readonly "CadenceMinimum"?: (number) | null;
        /** May be null. */
        readonly "Energy"?: (number) | null;
        /** May be null. */
        readonly "ElevationGain"?: (number) | null;
        /** May be null. */
        readonly "ElevationLoss"?: (number) | null;
        /** May be null. */
        readonly "ElevationMinimum"?: (number) | null;
        /** May be null. */
        readonly "ElevationAverage"?: (number) | null;
        /** May be null. */
        readonly "ElevationMaximum"?: (number) | null;
        /** May be null. */
        readonly "Grade"?: (number) | null;
        /** May be null. */
        readonly "EfficiencyFactor"?: (number) | null;
        /** May be null. */
        readonly "EnergyRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "SpeedPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "PowerBalanceRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerBalanceLeft"?: (unknown) | null;
        /** May be null. */
        readonly "VAM"?: (number) | null;
        /** May be null. */
        readonly "VAMWattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "WattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "VI"?: (number) | null;
    }) | null;
    /** May be null. */
    readonly "LapStats"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Name"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StartTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "EndTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "ElapsedTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StoppedTimeMs"?: (number) | null;
        /** May be null. */
        readonly "Tss"?: (number) | null;
        /** May be null. */
        readonly "TssCalculationMethod"?: (string) | null;
        /** May be null. */
        readonly "IF"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMinimum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMaximum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedMaximum"?: (number) | null;
        /** May be null. */
        readonly "SpeedMinimum"?: (number) | null;
        /** May be null. */
        readonly "NormalizedSpeed"?: (unknown) | null;
        /** May be null. */
        readonly "NormalizedPower"?: (number) | null;
        /** May be null. */
        readonly "PowerAverage"?: (number) | null;
        /** May be null. */
        readonly "PowerMaximum"?: (number) | null;
        /** May be null. */
        readonly "PowerMinimum"?: (number) | null;
        /** May be null. */
        readonly "TorqueAverage"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMaximum"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMinimum"?: (unknown) | null;
        /** May be null. */
        readonly "TempMin"?: (number) | null;
        /** May be null. */
        readonly "TempAvg"?: (number) | null;
        /** May be null. */
        readonly "TempMax"?: (number) | null;
        /** May be null. */
        readonly "CadenceAverage"?: (number) | null;
        /** May be null. */
        readonly "CadenceMaximum"?: (number) | null;
        /** May be null. */
        readonly "CadenceMinimum"?: (number) | null;
        /** May be null. */
        readonly "Energy"?: (number) | null;
        /** May be null. */
        readonly "ElevationGain"?: (number) | null;
        /** May be null. */
        readonly "ElevationLoss"?: (number) | null;
        /** May be null. */
        readonly "ElevationMinimum"?: (number) | null;
        /** May be null. */
        readonly "ElevationAverage"?: (number) | null;
        /** May be null. */
        readonly "ElevationMaximum"?: (number) | null;
        /** May be null. */
        readonly "Grade"?: (number) | null;
        /** May be null. */
        readonly "EfficiencyFactor"?: (number) | null;
        /** May be null. */
        readonly "EnergyRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "SpeedPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "PowerBalanceRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerBalanceLeft"?: (unknown) | null;
        /** May be null. */
        readonly "VAM"?: (number) | null;
        /** May be null. */
        readonly "VAMWattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "WattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "VI"?: (number) | null;
    })[]) | null;
};
/** Native schema Workouts_Get_Athlete_Mean_Max_Data. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Athlete_Mean_Max_Data = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "MeanMaxHeartRates"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxPowers"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (number) | null;
            /** May be null. */
            readonly "90Minutes"?: (number) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxCadences"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxSpeeds"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxSpeedsByDistance"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "400Meter"?: (number) | null;
            /** May be null. */
            readonly "800Meter"?: (number) | null;
            /** May be null. */
            readonly "1Kilometer"?: (number) | null;
            /** May be null. */
            readonly "1600Meter"?: (number) | null;
            /** May be null. */
            readonly "1Mile"?: (number) | null;
            /** May be null. */
            readonly "5Kilometer"?: (number) | null;
            /** May be null. */
            readonly "5Mile"?: (number) | null;
            /** May be null. */
            readonly "10Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "15Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "10Mile"?: (unknown) | null;
            /** May be null. */
            readonly "HalfMarathon"?: (unknown) | null;
            /** May be null. */
            readonly "30Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "Marathon"?: (unknown) | null;
            /** May be null. */
            readonly "50Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "100Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "100Mile"?: (unknown) | null;
        }) | null;
    }) | null;
};
/** Native schema Workouts_Get_Athlete_Time_in_Zones. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Athlete_Time_in_Zones = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInHeartRateZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInPowerZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "5"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInSpeedZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "5"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "6"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
};
/** Native schema Workouts_Get_Athlete_Workouts_By_Id. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Athlete_Workouts_By_Id = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Distance"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTime"?: (number) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
})[];
/** Native schema Workouts_Get_Athlete_Workouts. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Athlete_Workouts = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Distance"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTime"?: (number) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
})[];
/** Native schema Workouts_Get_By_Id. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_By_Id = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Distance"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTime"?: (number) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
})[];
/** Native schema Workouts_Get_Changed_For_Athlete. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Changed_For_Athlete = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Deleted"?: (readonly (number)[]) | null;
    /** May be null. */
    readonly "Modified"?: (readonly ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "LastModifiedDate"?: (string) | null;
        /** May be null. */
        readonly "Id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "AthleteId"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "WorkoutType"?: (string) | null;
        /** May be null. */
        readonly "Title"?: (unknown) | null;
        /** May be null. */
        readonly "WorkoutDay"?: (string) | null;
    })[]) | null;
};
/** Native schema Workouts_Get_Changed. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Changed = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Deleted"?: (readonly (number)[]) | null;
    /** May be null. */
    readonly "Modified"?: (readonly ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "LastModifiedDate"?: (string) | null;
        /** May be null. */
        readonly "Id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "AthleteId"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "WorkoutType"?: (string) | null;
        /** May be null. */
        readonly "Title"?: (unknown) | null;
        /** May be null. */
        readonly "WorkoutDay"?: (string) | null;
    })[]) | null;
};
/** Native schema Workouts_Get_Changes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Changes = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Deleted"?: (readonly (number)[]) | null;
    /** May be null. */
    readonly "Modified"?: (readonly ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "LastModifiedDate"?: (string) | null;
        /** May be null. */
        readonly "Id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "AthleteId"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "WorkoutType"?: (string) | null;
        /** May be null. */
        readonly "Title"?: (unknown) | null;
        /** May be null. */
        readonly "WorkoutDay"?: (string) | null;
    })[]) | null;
};
/** Native schema Workouts_Get_Details. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Details = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "WorkoutChannels"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Channels"?: (readonly (string)[]) | null;
        /** May be null. */
        readonly "Data"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Event"?: (string) | null;
            /** May be null. */
            readonly "MillisecondOffset"?: (number) | null;
            /** May be null. */
            readonly "Values"?: (readonly (number)[]) | null;
        })[]) | null;
    }) | null;
    /** May be null. */
    readonly "SwimStats"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "PoolLength"?: (number) | null;
        /** May be null. */
        readonly "PoolLengthUnit"?: (string) | null;
        /** May be null. */
        readonly "Lengths"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Id"?: (number | `${bigint}`) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StartTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "EndTimeMs"?: (number) | null;
            /** May be null. */
            readonly "StartDistance"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "TotalElapsedTime"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "TotalTimerTime"?: (number) | null;
            /** May be null. */
            readonly "TotalStrokes"?: (number) | null;
            /** May be null. */
            readonly "SpeedAverage"?: (number) | null;
            /** May be null. */
            readonly "StrokeCount"?: (unknown) | null;
            /** May be null. */
            readonly "CadenceAverage"?: (number) | null;
            /** May be null. */
            readonly "SwimStroke"?: (string) | null;
            /** May be null. */
            readonly "SwimLengthType"?: (string) | null;
            /** May be null. */
            readonly "Swolf"?: (number) | null;
            /** May be null. */
            readonly "HeartRateAverage"?: (number) | null;
        })[]) | null;
        /** May be null. */
        readonly "Stats"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "StartLengthIndex"?: (number) | null;
            /** May be null. */
            readonly "EndLengthIndex"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StartTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "EndTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "ElapsedTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "MovingTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StoppedTimeMs"?: (number) | null;
            /** May be null. */
            readonly "SwimStroke"?: (string) | null;
            /** May be null. */
            readonly "Distance"?: (number) | null;
            /** May be null. */
            readonly "DistanceNonDrill"?: (number) | null;
            /** May be null. */
            readonly "DistanceDrill"?: (number) | null;
            /** May be null. */
            readonly "PaceMinimum"?: (number) | null;
            /** May be null. */
            readonly "PaceMaximum"?: (number) | null;
            /** May be null. */
            readonly "PaceAverage"?: (number) | null;
            /** May be null. */
            readonly "TotalStrokes"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateMinimum"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateMaximum"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateAverage"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthMinimum"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthMaximum"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthAverage"?: (number) | null;
            /** May be null. */
            readonly "SwolfAverage"?: (number) | null;
            /** May be null. */
            readonly "DistancePerStroke"?: (number) | null;
            /** May be null. */
            readonly "HeartRateMinimum"?: (number) | null;
            /** May be null. */
            readonly "HeartRateMaximum"?: (number) | null;
            /** May be null. */
            readonly "HeartRateAverage"?: (number) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "WorkoutStats"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Name"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StartTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "EndTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "ElapsedTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StoppedTimeMs"?: (number) | null;
        /** May be null. */
        readonly "Tss"?: (number) | null;
        /** May be null. */
        readonly "TssCalculationMethod"?: (string) | null;
        /** May be null. */
        readonly "IF"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMinimum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMaximum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedMaximum"?: (number) | null;
        /** May be null. */
        readonly "SpeedMinimum"?: (number) | null;
        /** May be null. */
        readonly "NormalizedSpeed"?: (unknown) | null;
        /** May be null. */
        readonly "NormalizedPower"?: (number) | null;
        /** May be null. */
        readonly "PowerAverage"?: (number) | null;
        /** May be null. */
        readonly "PowerMaximum"?: (number) | null;
        /** May be null. */
        readonly "PowerMinimum"?: (number) | null;
        /** May be null. */
        readonly "TorqueAverage"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMaximum"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMinimum"?: (unknown) | null;
        /** May be null. */
        readonly "TempMin"?: (number) | null;
        /** May be null. */
        readonly "TempAvg"?: (number) | null;
        /** May be null. */
        readonly "TempMax"?: (number) | null;
        /** May be null. */
        readonly "CadenceAverage"?: (number) | null;
        /** May be null. */
        readonly "CadenceMaximum"?: (number) | null;
        /** May be null. */
        readonly "CadenceMinimum"?: (number) | null;
        /** May be null. */
        readonly "Energy"?: (number) | null;
        /** May be null. */
        readonly "ElevationGain"?: (number) | null;
        /** May be null. */
        readonly "ElevationLoss"?: (number) | null;
        /** May be null. */
        readonly "ElevationMinimum"?: (number) | null;
        /** May be null. */
        readonly "ElevationAverage"?: (number) | null;
        /** May be null. */
        readonly "ElevationMaximum"?: (number) | null;
        /** May be null. */
        readonly "Grade"?: (number) | null;
        /** May be null. */
        readonly "EfficiencyFactor"?: (number) | null;
        /** May be null. */
        readonly "EnergyRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "SpeedPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "PowerBalanceRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerBalanceLeft"?: (unknown) | null;
        /** May be null. */
        readonly "VAM"?: (number) | null;
        /** May be null. */
        readonly "VAMWattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "WattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "VI"?: (number) | null;
    }) | null;
    /** May be null. */
    readonly "LapStats"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Name"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StartTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "EndTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "ElapsedTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StoppedTimeMs"?: (number) | null;
        /** May be null. */
        readonly "Tss"?: (number) | null;
        /** May be null. */
        readonly "TssCalculationMethod"?: (string) | null;
        /** May be null. */
        readonly "IF"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMinimum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMaximum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedMaximum"?: (number) | null;
        /** May be null. */
        readonly "SpeedMinimum"?: (number) | null;
        /** May be null. */
        readonly "NormalizedSpeed"?: (unknown) | null;
        /** May be null. */
        readonly "NormalizedPower"?: (number) | null;
        /** May be null. */
        readonly "PowerAverage"?: (number) | null;
        /** May be null. */
        readonly "PowerMaximum"?: (number) | null;
        /** May be null. */
        readonly "PowerMinimum"?: (number) | null;
        /** May be null. */
        readonly "TorqueAverage"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMaximum"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMinimum"?: (unknown) | null;
        /** May be null. */
        readonly "TempMin"?: (number) | null;
        /** May be null. */
        readonly "TempAvg"?: (number) | null;
        /** May be null. */
        readonly "TempMax"?: (number) | null;
        /** May be null. */
        readonly "CadenceAverage"?: (number) | null;
        /** May be null. */
        readonly "CadenceMaximum"?: (number) | null;
        /** May be null. */
        readonly "CadenceMinimum"?: (number) | null;
        /** May be null. */
        readonly "Energy"?: (number) | null;
        /** May be null. */
        readonly "ElevationGain"?: (number) | null;
        /** May be null. */
        readonly "ElevationLoss"?: (number) | null;
        /** May be null. */
        readonly "ElevationMinimum"?: (number) | null;
        /** May be null. */
        readonly "ElevationAverage"?: (number) | null;
        /** May be null. */
        readonly "ElevationMaximum"?: (number) | null;
        /** May be null. */
        readonly "Grade"?: (number) | null;
        /** May be null. */
        readonly "EfficiencyFactor"?: (number) | null;
        /** May be null. */
        readonly "EnergyRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "SpeedPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "PowerBalanceRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerBalanceLeft"?: (unknown) | null;
        /** May be null. */
        readonly "VAM"?: (number) | null;
        /** May be null. */
        readonly "VAMWattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "WattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "VI"?: (number) | null;
    })[]) | null;
};
/** Native schema Workouts_Get_Mean_Max_Data. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Mean_Max_Data = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "MeanMaxHeartRates"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxPowers"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (number) | null;
            /** May be null. */
            readonly "90Minutes"?: (number) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxCadences"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxSpeeds"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxSpeedsByDistance"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "400Meter"?: (number) | null;
            /** May be null. */
            readonly "800Meter"?: (number) | null;
            /** May be null. */
            readonly "1Kilometer"?: (number) | null;
            /** May be null. */
            readonly "1600Meter"?: (number) | null;
            /** May be null. */
            readonly "1Mile"?: (number) | null;
            /** May be null. */
            readonly "5Kilometer"?: (number) | null;
            /** May be null. */
            readonly "5Mile"?: (number) | null;
            /** May be null. */
            readonly "10Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "15Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "10Mile"?: (unknown) | null;
            /** May be null. */
            readonly "HalfMarathon"?: (unknown) | null;
            /** May be null. */
            readonly "30Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "Marathon"?: (unknown) | null;
            /** May be null. */
            readonly "50Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "100Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "100Mile"?: (unknown) | null;
        }) | null;
    }) | null;
};
/** Native schema Workouts_Get_Time_in_Zones. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get_Time_in_Zones = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInHeartRateZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInPowerZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "5"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInSpeedZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "5"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "6"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
};
/** Native schema Workouts_Get. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Get = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Distance"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTime"?: (number) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
})[];
/** Native schema Workouts_Object. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Object = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "AthleteId"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "CadenceAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "CadenceMaximum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Calories"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Completed"?: (boolean) | null;
    /** May be null. */
    readonly "Distance"?: (number) | null;
    /** May be null. */
    readonly "ElevationAverage"?: (number) | null;
    /** May be null. */
    readonly "ElevationGain"?: (number) | null;
    /** May be null. */
    readonly "ElevationLoss"?: (number) | null;
    /** May be null. */
    readonly "ElevationMaximum"?: (number) | null;
    /** May be null. */
    readonly "ElevationMinimum"?: (number) | null;
    /** May be null. */
    readonly "Energy"?: (number) | null;
    /** May be null. */
    readonly "HeartRateAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "HeartRateMaximum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "HeartRateMinimum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "IF"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "NormalizedPower"?: (number) | null;
    /** May be null. */
    readonly "PowerAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "PowerMaximum"?: ((number | number | `${bigint}`)) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
    /** May be null. */
    readonly "TempAvg"?: (number) | null;
    /** May be null. */
    readonly "TempMax"?: (number) | null;
    /** May be null. */
    readonly "TempMin"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTime"?: (number) | null;
    /** May be null. */
    readonly "TssActual"?: (number) | null;
    /** May be null. */
    readonly "TssCalculationMethod"?: (string) | null;
    /** May be null. */
    readonly "VelocityAverage"?: (number) | null;
    /** May be null. */
    readonly "VelocityMaximum"?: (number) | null;
    /** May be null. */
    readonly "WorkoutDay"?: (string) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "DistancePlanned"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "LastModifiedDate"?: (string) | null;
    /** May be null. */
    readonly "PreActivityComment"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTimePlanned"?: (string) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimePlanned"?: (number) | null;
    /** May be null. */
    readonly "WorkoutFileFormats"?: (string) | null;
    /** May be null. */
    readonly "Url"?: (string) | null;
    /** May be null. */
    readonly "CaloriesPlanned"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "ElevationGainPlanned"?: (number) | null;
    /** Documented units/context: kilojoule. May be null. */
    readonly "EnergyPlanned"?: (number) | null;
    /** May be null. */
    readonly "Feeling"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "IFPlanned"?: (number) | null;
    /** May be null. */
    readonly "NormalizedSpeed"?: (number) | null;
    /** May be null. */
    readonly "Rpe"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Tags"?: (string) | null;
    /** May be null. */
    readonly "TorqueAverage"?: (number) | null;
    /** May be null. */
    readonly "TorqueMaximum"?: (number) | null;
    /** May be null. */
    readonly "TssPlanned"?: (number) | null;
    /** May be null. */
    readonly "VelocityPlanned"?: (number) | null;
    /** May be null. */
    readonly "Hidden"?: (boolean) | null;
    /** May be null. */
    readonly "Locked"?: (boolean) | null;
};
/** Native schema Workouts_Update. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireWorkouts_Update = {
    readonly [field: string]: unknown;
};
/** Native schema _Footer. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWire_Footer = {
    readonly [field: string]: unknown;
};
/** Native schema _Sidebar. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWire_Sidebar = {
    readonly [field: string]: unknown;
};
/** Native schema Response_version. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_version = {
    readonly [field: string]: unknown;
};
/** Native schema Response_athleteProfile. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_athleteProfile = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FirstName"?: (string) | null;
    /** May be null. */
    readonly "LastName"?: (string) | null;
    /** May be null. */
    readonly "Email"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeZone"?: (string) | null;
    /** May be null. */
    readonly "BirthMonth"?: (string) | null;
    /** May be null. */
    readonly "Sex"?: (string) | null;
    /** May be null. */
    readonly "CoachedBy"?: (number) | null;
    /** May be null. */
    readonly "Weight"?: (number) | null;
    /** May be null. */
    readonly "IsPremium"?: (boolean) | null;
    /** May be null. */
    readonly "PreferredUnits"?: (string) | null;
};
/** Native schema Response_athleteZones. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_athleteZones = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "HeartRateZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "MaximumHeartRate"?: (number) | null;
            /** May be null. */
            readonly "RestingHeartRate"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "SpeedZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Swim"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Run"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "PowerZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
};
/** Native schema Response_athleteZonesByType. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_athleteZonesByType = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "SpeedZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Swim"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Run"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
};
/** Native schema Response_coachProfile. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_coachProfile = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "CoachId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FirstName"?: (string) | null;
    /** May be null. */
    readonly "LastName"?: (string) | null;
};
/** Native schema Response_coachAthletes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_coachAthletes = readonly ({
    readonly [field: string]: unknown;
})[];
/** Native schema Response_coachAthleteZones. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_coachAthleteZones = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "HeartRateZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "MaximumHeartRate"?: (number) | null;
            /** May be null. */
            readonly "RestingHeartRate"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "SpeedZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Swim"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Run"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "PowerZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
};
/** Native schema Response_coachAthleteZonesByType. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_coachAthleteZonesByType = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "SpeedZones"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Default"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Swim"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
        /** May be null. */
        readonly "Run"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Zones"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Label"?: (string) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
            })[]) | null;
            /** May be null. */
            readonly "Threshold"?: (number) | null;
            /** May be null. */
            readonly "WorkoutType"?: (string) | null;
        }) | null;
    }) | null;
};
/** Native schema Response_coachAssistants. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_coachAssistants = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FirstName"?: (string) | null;
    /** May be null. */
    readonly "LastName"?: (string) | null;
})[];
/** Native schema Response_coachAssistant. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_coachAssistant = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FirstName"?: (string) | null;
    /** May be null. */
    readonly "LastName"?: (string) | null;
})[];
/** Native schema Response_coachAssistantAthletes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_coachAssistantAthletes = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "FirstName"?: (string) | null;
    /** May be null. */
    readonly "LastName"?: (string) | null;
    /** May be null. */
    readonly "Email"?: (string) | null;
    /** May be null. */
    readonly "CoachedBy"?: (number) | null;
})[];
/** Native schema Response_availability. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_availability = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "LimitedAvailability"?: (boolean) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "PersonId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartDate"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "EndDate"?: (string) | null;
    /** May be null. */
    readonly "Type"?: (number) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "Reason"?: (string) | null;
    /** May be null. */
    readonly "AvailableSportTypes"?: (readonly (unknown)[]) | null;
};
/** Native schema Response_nutrition. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_nutrition = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "NutritionId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "NutritionDate"?: (string) | null;
    /** May be null. */
    readonly "Calories"?: (number) | null;
    /** May be null. */
    readonly "Carbohydrates"?: (number) | null;
    /** May be null. */
    readonly "Fat"?: (number) | null;
    /** May be null. */
    readonly "Protein"?: (number) | null;
};
/** Native schema Response_workouts. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_workouts = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "AthleteId"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "CadenceAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "CadenceMaximum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Calories"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Completed"?: (boolean) | null;
    /** May be null. */
    readonly "Distance"?: (number) | null;
    /** May be null. */
    readonly "ElevationAverage"?: (number) | null;
    /** May be null. */
    readonly "ElevationGain"?: (number) | null;
    /** May be null. */
    readonly "ElevationLoss"?: (number) | null;
    /** May be null. */
    readonly "ElevationMaximum"?: (number) | null;
    /** May be null. */
    readonly "ElevationMinimum"?: (number) | null;
    /** May be null. */
    readonly "Energy"?: (number) | null;
    /** May be null. */
    readonly "HeartRateAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "HeartRateMaximum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "HeartRateMinimum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "IF"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "NormalizedPower"?: (number) | null;
    /** May be null. */
    readonly "PowerAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "PowerMaximum"?: ((number | number | `${bigint}`)) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
    /** May be null. */
    readonly "TempAvg"?: (number) | null;
    /** May be null. */
    readonly "TempMax"?: (number) | null;
    /** May be null. */
    readonly "TempMin"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTime"?: (number) | null;
    /** May be null. */
    readonly "TssActual"?: (number) | null;
    /** May be null. */
    readonly "TssCalculationMethod"?: (string) | null;
    /** May be null. */
    readonly "VelocityAverage"?: (number) | null;
    /** May be null. */
    readonly "VelocityMaximum"?: (number) | null;
    /** May be null. */
    readonly "WorkoutDay"?: (string) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "DistancePlanned"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "LastModifiedDate"?: (string) | null;
    /** May be null. */
    readonly "PreActivityComment"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTimePlanned"?: (string) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimePlanned"?: (number) | null;
    /** May be null. */
    readonly "WorkoutFileFormats"?: (string) | null;
    /** May be null. */
    readonly "Url"?: (string) | null;
    /** May be null. */
    readonly "CaloriesPlanned"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "ElevationGainPlanned"?: (number) | null;
    /** Documented units/context: kilojoule. May be null. */
    readonly "EnergyPlanned"?: (number) | null;
    /** May be null. */
    readonly "Feeling"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "IFPlanned"?: (number) | null;
    /** May be null. */
    readonly "NormalizedSpeed"?: (number) | null;
    /** May be null. */
    readonly "Rpe"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Tags"?: (string) | null;
    /** May be null. */
    readonly "TorqueAverage"?: (number) | null;
    /** May be null. */
    readonly "TorqueMaximum"?: (number) | null;
    /** May be null. */
    readonly "TssPlanned"?: (number) | null;
    /** May be null. */
    readonly "VelocityPlanned"?: (number) | null;
    /** May be null. */
    readonly "Hidden"?: (boolean) | null;
    /** May be null. */
    readonly "Locked"?: (boolean) | null;
})[];
/** Native schema Response_athleteWorkouts. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_athleteWorkouts = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "AthleteId"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "CadenceAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "CadenceMaximum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Calories"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Completed"?: (boolean) | null;
    /** May be null. */
    readonly "Distance"?: (number) | null;
    /** May be null. */
    readonly "ElevationAverage"?: (number) | null;
    /** May be null. */
    readonly "ElevationGain"?: (number) | null;
    /** May be null. */
    readonly "ElevationLoss"?: (number) | null;
    /** May be null. */
    readonly "ElevationMaximum"?: (number) | null;
    /** May be null. */
    readonly "ElevationMinimum"?: (number) | null;
    /** May be null. */
    readonly "Energy"?: (number) | null;
    /** May be null. */
    readonly "HeartRateAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "HeartRateMaximum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "HeartRateMinimum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "IF"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "NormalizedPower"?: (number) | null;
    /** May be null. */
    readonly "PowerAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "PowerMaximum"?: ((number | number | `${bigint}`)) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
    /** May be null. */
    readonly "TempAvg"?: (number) | null;
    /** May be null. */
    readonly "TempMax"?: (number) | null;
    /** May be null. */
    readonly "TempMin"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTime"?: (number) | null;
    /** May be null. */
    readonly "TssActual"?: (number) | null;
    /** May be null. */
    readonly "TssCalculationMethod"?: (string) | null;
    /** May be null. */
    readonly "VelocityAverage"?: (number) | null;
    /** May be null. */
    readonly "VelocityMaximum"?: (number) | null;
    /** May be null. */
    readonly "WorkoutDay"?: (string) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "DistancePlanned"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "LastModifiedDate"?: (string) | null;
    /** May be null. */
    readonly "PreActivityComment"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTimePlanned"?: (string) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimePlanned"?: (number) | null;
    /** May be null. */
    readonly "WorkoutFileFormats"?: (string) | null;
    /** May be null. */
    readonly "Url"?: (string) | null;
    /** May be null. */
    readonly "CaloriesPlanned"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "ElevationGainPlanned"?: (number) | null;
    /** Documented units/context: kilojoule. May be null. */
    readonly "EnergyPlanned"?: (number) | null;
    /** May be null. */
    readonly "Feeling"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "IFPlanned"?: (number) | null;
    /** May be null. */
    readonly "NormalizedSpeed"?: (number) | null;
    /** May be null. */
    readonly "Rpe"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Tags"?: (string) | null;
    /** May be null. */
    readonly "TorqueAverage"?: (number) | null;
    /** May be null. */
    readonly "TorqueMaximum"?: (number) | null;
    /** May be null. */
    readonly "TssPlanned"?: (number) | null;
    /** May be null. */
    readonly "VelocityPlanned"?: (number) | null;
    /** May be null. */
    readonly "Hidden"?: (boolean) | null;
    /** May be null. */
    readonly "Locked"?: (boolean) | null;
})[];
/** Native schema Response_changedWorkouts. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_changedWorkouts = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Deleted"?: (readonly (number)[]) | null;
    /** May be null. */
    readonly "Modified"?: (readonly ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "LastModifiedDate"?: (string) | null;
        /** May be null. */
        readonly "Id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "AthleteId"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "WorkoutType"?: (string) | null;
        /** May be null. */
        readonly "Title"?: (unknown) | null;
        /** May be null. */
        readonly "WorkoutDay"?: (string) | null;
    })[]) | null;
};
/** Native schema Response_athleteChangedWorkouts. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_athleteChangedWorkouts = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Deleted"?: (readonly (number)[]) | null;
    /** May be null. */
    readonly "Modified"?: (readonly ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "LastModifiedDate"?: (string) | null;
        /** May be null. */
        readonly "Id"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "AthleteId"?: (number | `${bigint}`) | null;
        /** May be null. */
        readonly "WorkoutType"?: (string) | null;
        /** May be null. */
        readonly "Title"?: (unknown) | null;
        /** May be null. */
        readonly "WorkoutDay"?: (string) | null;
    })[]) | null;
};
/** Native schema Response_workout. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_workout = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "AthleteId"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "CadenceAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "CadenceMaximum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Calories"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Completed"?: (boolean) | null;
    /** May be null. */
    readonly "Distance"?: (number) | null;
    /** May be null. */
    readonly "ElevationAverage"?: (number) | null;
    /** May be null. */
    readonly "ElevationGain"?: (number) | null;
    /** May be null. */
    readonly "ElevationLoss"?: (number) | null;
    /** May be null. */
    readonly "ElevationMaximum"?: (number) | null;
    /** May be null. */
    readonly "ElevationMinimum"?: (number) | null;
    /** May be null. */
    readonly "Energy"?: (number) | null;
    /** May be null. */
    readonly "HeartRateAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "HeartRateMaximum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "HeartRateMinimum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "IF"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "NormalizedPower"?: (number) | null;
    /** May be null. */
    readonly "PowerAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "PowerMaximum"?: ((number | number | `${bigint}`)) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
    /** May be null. */
    readonly "TempAvg"?: (number) | null;
    /** May be null. */
    readonly "TempMax"?: (number) | null;
    /** May be null. */
    readonly "TempMin"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTime"?: (number) | null;
    /** May be null. */
    readonly "TssActual"?: (number) | null;
    /** May be null. */
    readonly "TssCalculationMethod"?: (string) | null;
    /** May be null. */
    readonly "VelocityAverage"?: (number) | null;
    /** May be null. */
    readonly "VelocityMaximum"?: (number) | null;
    /** May be null. */
    readonly "WorkoutDay"?: (string) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "DistancePlanned"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "LastModifiedDate"?: (string) | null;
    /** May be null. */
    readonly "PreActivityComment"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTimePlanned"?: (string) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimePlanned"?: (number) | null;
    /** May be null. */
    readonly "WorkoutFileFormats"?: (string) | null;
    /** May be null. */
    readonly "Url"?: (string) | null;
    /** May be null. */
    readonly "CaloriesPlanned"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "ElevationGainPlanned"?: (number) | null;
    /** Documented units/context: kilojoule. May be null. */
    readonly "EnergyPlanned"?: (number) | null;
    /** May be null. */
    readonly "Feeling"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "IFPlanned"?: (number) | null;
    /** May be null. */
    readonly "NormalizedSpeed"?: (number) | null;
    /** May be null. */
    readonly "Rpe"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Tags"?: (string) | null;
    /** May be null. */
    readonly "TorqueAverage"?: (number) | null;
    /** May be null. */
    readonly "TorqueMaximum"?: (number) | null;
    /** May be null. */
    readonly "TssPlanned"?: (number) | null;
    /** May be null. */
    readonly "VelocityPlanned"?: (number) | null;
    /** May be null. */
    readonly "Hidden"?: (boolean) | null;
    /** May be null. */
    readonly "Locked"?: (boolean) | null;
};
/** Native schema Response_athleteWorkout. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_athleteWorkout = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "AthleteId"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "CadenceAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "CadenceMaximum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Calories"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Completed"?: (boolean) | null;
    /** May be null. */
    readonly "Distance"?: (number) | null;
    /** May be null. */
    readonly "ElevationAverage"?: (number) | null;
    /** May be null. */
    readonly "ElevationGain"?: (number) | null;
    /** May be null. */
    readonly "ElevationLoss"?: (number) | null;
    /** May be null. */
    readonly "ElevationMaximum"?: (number) | null;
    /** May be null. */
    readonly "ElevationMinimum"?: (number) | null;
    /** May be null. */
    readonly "Energy"?: (number) | null;
    /** May be null. */
    readonly "HeartRateAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "HeartRateMaximum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "HeartRateMinimum"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "IF"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "NormalizedPower"?: (number) | null;
    /** May be null. */
    readonly "PowerAverage"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "PowerMaximum"?: ((number | number | `${bigint}`)) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTime"?: (string) | null;
    /** May be null. */
    readonly "TempAvg"?: (number) | null;
    /** May be null. */
    readonly "TempMax"?: (number) | null;
    /** May be null. */
    readonly "TempMin"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTime"?: (number) | null;
    /** May be null. */
    readonly "TssActual"?: (number) | null;
    /** May be null. */
    readonly "TssCalculationMethod"?: (string) | null;
    /** May be null. */
    readonly "VelocityAverage"?: (number) | null;
    /** May be null. */
    readonly "VelocityMaximum"?: (number) | null;
    /** May be null. */
    readonly "WorkoutDay"?: (string) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "DistancePlanned"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "LastModifiedDate"?: (string) | null;
    /** May be null. */
    readonly "PreActivityComment"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTimePlanned"?: (string) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimePlanned"?: (number) | null;
    /** May be null. */
    readonly "WorkoutFileFormats"?: (string) | null;
    /** May be null. */
    readonly "Url"?: (string) | null;
    /** May be null. */
    readonly "CaloriesPlanned"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "ElevationGainPlanned"?: (number) | null;
    /** Documented units/context: kilojoule. May be null. */
    readonly "EnergyPlanned"?: (number) | null;
    /** May be null. */
    readonly "Feeling"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "IFPlanned"?: (number) | null;
    /** May be null. */
    readonly "NormalizedSpeed"?: (number) | null;
    /** May be null. */
    readonly "Rpe"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Tags"?: (string) | null;
    /** May be null. */
    readonly "TorqueAverage"?: (number) | null;
    /** May be null. */
    readonly "TorqueMaximum"?: (number) | null;
    /** May be null. */
    readonly "TssPlanned"?: (number) | null;
    /** May be null. */
    readonly "VelocityPlanned"?: (number) | null;
    /** May be null. */
    readonly "Hidden"?: (boolean) | null;
    /** May be null. */
    readonly "Locked"?: (boolean) | null;
};
/** Native schema Response_meanMaxes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_meanMaxes = ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "MeanMaxHeartRates"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxPowers"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (number) | null;
            /** May be null. */
            readonly "90Minutes"?: (number) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxCadences"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxSpeeds"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxSpeedsByDistance"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "400Meter"?: (number) | null;
            /** May be null. */
            readonly "800Meter"?: (number) | null;
            /** May be null. */
            readonly "1Kilometer"?: (number) | null;
            /** May be null. */
            readonly "1600Meter"?: (number) | null;
            /** May be null. */
            readonly "1Mile"?: (number) | null;
            /** May be null. */
            readonly "5Kilometer"?: (number) | null;
            /** May be null. */
            readonly "5Mile"?: (number) | null;
            /** May be null. */
            readonly "10Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "15Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "10Mile"?: (unknown) | null;
            /** May be null. */
            readonly "HalfMarathon"?: (unknown) | null;
            /** May be null. */
            readonly "30Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "Marathon"?: (unknown) | null;
            /** May be null. */
            readonly "50Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "100Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "100Mile"?: (unknown) | null;
        }) | null;
    }) | null;
}) | null;
/** Native schema Response_athleteMeanMaxes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_athleteMeanMaxes = ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "MeanMaxHeartRates"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxPowers"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (number) | null;
            /** May be null. */
            readonly "90Minutes"?: (number) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxCadences"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxSpeeds"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "5Seconds"?: (number) | null;
            /** May be null. */
            readonly "10Seconds"?: (number) | null;
            /** May be null. */
            readonly "12Seconds"?: (number) | null;
            /** May be null. */
            readonly "20Seconds"?: (number) | null;
            /** May be null. */
            readonly "30Seconds"?: (number) | null;
            /** May be null. */
            readonly "1Minute"?: (number) | null;
            /** May be null. */
            readonly "2Minutes"?: (number) | null;
            /** May be null. */
            readonly "5Minutes"?: (number) | null;
            /** May be null. */
            readonly "6Minutes"?: (number) | null;
            /** May be null. */
            readonly "10Minutes"?: (number) | null;
            /** May be null. */
            readonly "12Minutes"?: (number) | null;
            /** May be null. */
            readonly "20Minutes"?: (number) | null;
            /** May be null. */
            readonly "30Minutes"?: (number) | null;
            /** May be null. */
            readonly "1Hour"?: (unknown) | null;
            /** May be null. */
            readonly "90Minutes"?: (unknown) | null;
            /** May be null. */
            readonly "3Hours"?: (unknown) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "MeanMaxSpeedsByDistance"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "MeanMaxes"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "400Meter"?: (number) | null;
            /** May be null. */
            readonly "800Meter"?: (number) | null;
            /** May be null. */
            readonly "1Kilometer"?: (number) | null;
            /** May be null. */
            readonly "1600Meter"?: (number) | null;
            /** May be null. */
            readonly "1Mile"?: (number) | null;
            /** May be null. */
            readonly "5Kilometer"?: (number) | null;
            /** May be null. */
            readonly "5Mile"?: (number) | null;
            /** May be null. */
            readonly "10Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "15Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "10Mile"?: (unknown) | null;
            /** May be null. */
            readonly "HalfMarathon"?: (unknown) | null;
            /** May be null. */
            readonly "30Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "Marathon"?: (unknown) | null;
            /** May be null. */
            readonly "50Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "100Kilometer"?: (unknown) | null;
            /** May be null. */
            readonly "100Mile"?: (unknown) | null;
        }) | null;
    }) | null;
}) | null;
/** Native schema Response_timeInZones. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_timeInZones = ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInHeartRateZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInPowerZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "5"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInSpeedZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "5"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "6"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
}) | null;
/** Native schema Response_athleteTimeInZones. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_athleteTimeInZones = ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInHeartRateZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInPowerZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "5"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInSpeedZones"?: ({
        readonly [field: string]: unknown;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "TimeInZones"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "0"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "1"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "2"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "3"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "4"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "5"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "6"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Seconds"?: (number) | null;
                /** May be null. */
                readonly "Minimum"?: (number) | null;
                /** May be null. */
                readonly "Maximum"?: (number) | null;
                /** May be null. */
                readonly "Label"?: (string) | null;
            }) | null;
        }) | null;
        /** May be null. */
        readonly "Maximum"?: (number) | null;
        /** May be null. */
        readonly "Threshold"?: (number) | null;
        /** May be null. */
        readonly "Resting"?: (number) | null;
    }) | null;
}) | null;
/** Native schema Response_details. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_details = ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "WorkoutChannels"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Channels"?: (readonly (string)[]) | null;
        /** May be null. */
        readonly "Data"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Event"?: (string) | null;
            /** May be null. */
            readonly "MillisecondOffset"?: (number) | null;
            /** May be null. */
            readonly "Values"?: (readonly (number)[]) | null;
        })[]) | null;
    }) | null;
    /** May be null. */
    readonly "SwimStats"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "PoolLength"?: (number) | null;
        /** May be null. */
        readonly "PoolLengthUnit"?: (string) | null;
        /** May be null. */
        readonly "Lengths"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Id"?: (number | `${bigint}`) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StartTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "EndTimeMs"?: (number) | null;
            /** May be null. */
            readonly "StartDistance"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "TotalElapsedTime"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "TotalTimerTime"?: (number) | null;
            /** May be null. */
            readonly "TotalStrokes"?: (number) | null;
            /** May be null. */
            readonly "SpeedAverage"?: (number) | null;
            /** May be null. */
            readonly "StrokeCount"?: (unknown) | null;
            /** May be null. */
            readonly "CadenceAverage"?: (number) | null;
            /** May be null. */
            readonly "SwimStroke"?: (string) | null;
            /** May be null. */
            readonly "SwimLengthType"?: (string) | null;
            /** May be null. */
            readonly "Swolf"?: (number) | null;
            /** May be null. */
            readonly "HeartRateAverage"?: (number) | null;
        })[]) | null;
        /** May be null. */
        readonly "Stats"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "StartLengthIndex"?: (number) | null;
            /** May be null. */
            readonly "EndLengthIndex"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StartTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "EndTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "ElapsedTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "MovingTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StoppedTimeMs"?: (number) | null;
            /** May be null. */
            readonly "SwimStroke"?: (string) | null;
            /** May be null. */
            readonly "Distance"?: (number) | null;
            /** May be null. */
            readonly "DistanceNonDrill"?: (number) | null;
            /** May be null. */
            readonly "DistanceDrill"?: (number) | null;
            /** May be null. */
            readonly "PaceMinimum"?: (number) | null;
            /** May be null. */
            readonly "PaceMaximum"?: (number) | null;
            /** May be null. */
            readonly "PaceAverage"?: (number) | null;
            /** May be null. */
            readonly "TotalStrokes"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateMinimum"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateMaximum"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateAverage"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthMinimum"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthMaximum"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthAverage"?: (number) | null;
            /** May be null. */
            readonly "SwolfAverage"?: (number) | null;
            /** May be null. */
            readonly "DistancePerStroke"?: (number) | null;
            /** May be null. */
            readonly "HeartRateMinimum"?: (number) | null;
            /** May be null. */
            readonly "HeartRateMaximum"?: (number) | null;
            /** May be null. */
            readonly "HeartRateAverage"?: (number) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "WorkoutStats"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Name"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StartTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "EndTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "ElapsedTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StoppedTimeMs"?: (number) | null;
        /** May be null. */
        readonly "Tss"?: (number) | null;
        /** May be null. */
        readonly "TssCalculationMethod"?: (string) | null;
        /** May be null. */
        readonly "IF"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMinimum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMaximum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedMaximum"?: (number) | null;
        /** May be null. */
        readonly "SpeedMinimum"?: (number) | null;
        /** May be null. */
        readonly "NormalizedSpeed"?: (unknown) | null;
        /** May be null. */
        readonly "NormalizedPower"?: (number) | null;
        /** May be null. */
        readonly "PowerAverage"?: (number) | null;
        /** May be null. */
        readonly "PowerMaximum"?: (number) | null;
        /** May be null. */
        readonly "PowerMinimum"?: (number) | null;
        /** May be null. */
        readonly "TorqueAverage"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMaximum"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMinimum"?: (unknown) | null;
        /** May be null. */
        readonly "TempMin"?: (number) | null;
        /** May be null. */
        readonly "TempAvg"?: (number) | null;
        /** May be null. */
        readonly "TempMax"?: (number) | null;
        /** May be null. */
        readonly "CadenceAverage"?: (number) | null;
        /** May be null. */
        readonly "CadenceMaximum"?: (number) | null;
        /** May be null. */
        readonly "CadenceMinimum"?: (number) | null;
        /** May be null. */
        readonly "Energy"?: (number) | null;
        /** May be null. */
        readonly "ElevationGain"?: (number) | null;
        /** May be null. */
        readonly "ElevationLoss"?: (number) | null;
        /** May be null. */
        readonly "ElevationMinimum"?: (number) | null;
        /** May be null. */
        readonly "ElevationAverage"?: (number) | null;
        /** May be null. */
        readonly "ElevationMaximum"?: (number) | null;
        /** May be null. */
        readonly "Grade"?: (number) | null;
        /** May be null. */
        readonly "EfficiencyFactor"?: (number) | null;
        /** May be null. */
        readonly "EnergyRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "SpeedPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "PowerBalanceRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerBalanceLeft"?: (unknown) | null;
        /** May be null. */
        readonly "VAM"?: (number) | null;
        /** May be null. */
        readonly "VAMWattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "WattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "VI"?: (number) | null;
    }) | null;
    /** May be null. */
    readonly "LapStats"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Name"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StartTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "EndTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "ElapsedTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StoppedTimeMs"?: (number) | null;
        /** May be null. */
        readonly "Tss"?: (number) | null;
        /** May be null. */
        readonly "TssCalculationMethod"?: (string) | null;
        /** May be null. */
        readonly "IF"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMinimum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMaximum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedMaximum"?: (number) | null;
        /** May be null. */
        readonly "SpeedMinimum"?: (number) | null;
        /** May be null. */
        readonly "NormalizedSpeed"?: (unknown) | null;
        /** May be null. */
        readonly "NormalizedPower"?: (number) | null;
        /** May be null. */
        readonly "PowerAverage"?: (number) | null;
        /** May be null. */
        readonly "PowerMaximum"?: (number) | null;
        /** May be null. */
        readonly "PowerMinimum"?: (number) | null;
        /** May be null. */
        readonly "TorqueAverage"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMaximum"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMinimum"?: (unknown) | null;
        /** May be null. */
        readonly "TempMin"?: (number) | null;
        /** May be null. */
        readonly "TempAvg"?: (number) | null;
        /** May be null. */
        readonly "TempMax"?: (number) | null;
        /** May be null. */
        readonly "CadenceAverage"?: (number) | null;
        /** May be null. */
        readonly "CadenceMaximum"?: (number) | null;
        /** May be null. */
        readonly "CadenceMinimum"?: (number) | null;
        /** May be null. */
        readonly "Energy"?: (number) | null;
        /** May be null. */
        readonly "ElevationGain"?: (number) | null;
        /** May be null. */
        readonly "ElevationLoss"?: (number) | null;
        /** May be null. */
        readonly "ElevationMinimum"?: (number) | null;
        /** May be null. */
        readonly "ElevationAverage"?: (number) | null;
        /** May be null. */
        readonly "ElevationMaximum"?: (number) | null;
        /** May be null. */
        readonly "Grade"?: (number) | null;
        /** May be null. */
        readonly "EfficiencyFactor"?: (number) | null;
        /** May be null. */
        readonly "EnergyRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "SpeedPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "PowerBalanceRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerBalanceLeft"?: (unknown) | null;
        /** May be null. */
        readonly "VAM"?: (number) | null;
        /** May be null. */
        readonly "VAMWattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "WattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "VI"?: (number) | null;
    })[]) | null;
}) | null;
/** Native schema Response_athleteDetails. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_athleteDetails = ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "WorkoutId"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "WorkoutChannels"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Channels"?: (readonly (string)[]) | null;
        /** May be null. */
        readonly "Data"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Event"?: (string) | null;
            /** May be null. */
            readonly "MillisecondOffset"?: (number) | null;
            /** May be null. */
            readonly "Values"?: (readonly (number)[]) | null;
        })[]) | null;
    }) | null;
    /** May be null. */
    readonly "SwimStats"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "PoolLength"?: (number) | null;
        /** May be null. */
        readonly "PoolLengthUnit"?: (string) | null;
        /** May be null. */
        readonly "Lengths"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Id"?: (number | `${bigint}`) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StartTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "EndTimeMs"?: (number) | null;
            /** May be null. */
            readonly "StartDistance"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "TotalElapsedTime"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "TotalTimerTime"?: (number) | null;
            /** May be null. */
            readonly "TotalStrokes"?: (number) | null;
            /** May be null. */
            readonly "SpeedAverage"?: (number) | null;
            /** May be null. */
            readonly "StrokeCount"?: (unknown) | null;
            /** May be null. */
            readonly "CadenceAverage"?: (number) | null;
            /** May be null. */
            readonly "SwimStroke"?: (string) | null;
            /** May be null. */
            readonly "SwimLengthType"?: (string) | null;
            /** May be null. */
            readonly "Swolf"?: (number) | null;
            /** May be null. */
            readonly "HeartRateAverage"?: (number) | null;
        })[]) | null;
        /** May be null. */
        readonly "Stats"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "StartLengthIndex"?: (number) | null;
            /** May be null. */
            readonly "EndLengthIndex"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StartTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "EndTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "ElapsedTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "MovingTimeMs"?: (number) | null;
            /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
            readonly "StoppedTimeMs"?: (number) | null;
            /** May be null. */
            readonly "SwimStroke"?: (string) | null;
            /** May be null. */
            readonly "Distance"?: (number) | null;
            /** May be null. */
            readonly "DistanceNonDrill"?: (number) | null;
            /** May be null. */
            readonly "DistanceDrill"?: (number) | null;
            /** May be null. */
            readonly "PaceMinimum"?: (number) | null;
            /** May be null. */
            readonly "PaceMaximum"?: (number) | null;
            /** May be null. */
            readonly "PaceAverage"?: (number) | null;
            /** May be null. */
            readonly "TotalStrokes"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateMinimum"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateMaximum"?: (number) | null;
            /** May be null. */
            readonly "StrokeRateAverage"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthMinimum"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthMaximum"?: (number) | null;
            /** May be null. */
            readonly "StrokesPerLengthAverage"?: (number) | null;
            /** May be null. */
            readonly "SwolfAverage"?: (number) | null;
            /** May be null. */
            readonly "DistancePerStroke"?: (number) | null;
            /** May be null. */
            readonly "HeartRateMinimum"?: (number) | null;
            /** May be null. */
            readonly "HeartRateMaximum"?: (number) | null;
            /** May be null. */
            readonly "HeartRateAverage"?: (number) | null;
        }) | null;
    }) | null;
    /** May be null. */
    readonly "WorkoutStats"?: ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Name"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StartTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "EndTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "ElapsedTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StoppedTimeMs"?: (number) | null;
        /** May be null. */
        readonly "Tss"?: (number) | null;
        /** May be null. */
        readonly "TssCalculationMethod"?: (string) | null;
        /** May be null. */
        readonly "IF"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMinimum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMaximum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedMaximum"?: (number) | null;
        /** May be null. */
        readonly "SpeedMinimum"?: (number) | null;
        /** May be null. */
        readonly "NormalizedSpeed"?: (unknown) | null;
        /** May be null. */
        readonly "NormalizedPower"?: (number) | null;
        /** May be null. */
        readonly "PowerAverage"?: (number) | null;
        /** May be null. */
        readonly "PowerMaximum"?: (number) | null;
        /** May be null. */
        readonly "PowerMinimum"?: (number) | null;
        /** May be null. */
        readonly "TorqueAverage"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMaximum"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMinimum"?: (unknown) | null;
        /** May be null. */
        readonly "TempMin"?: (number) | null;
        /** May be null. */
        readonly "TempAvg"?: (number) | null;
        /** May be null. */
        readonly "TempMax"?: (number) | null;
        /** May be null. */
        readonly "CadenceAverage"?: (number) | null;
        /** May be null. */
        readonly "CadenceMaximum"?: (number) | null;
        /** May be null. */
        readonly "CadenceMinimum"?: (number) | null;
        /** May be null. */
        readonly "Energy"?: (number) | null;
        /** May be null. */
        readonly "ElevationGain"?: (number) | null;
        /** May be null. */
        readonly "ElevationLoss"?: (number) | null;
        /** May be null. */
        readonly "ElevationMinimum"?: (number) | null;
        /** May be null. */
        readonly "ElevationAverage"?: (number) | null;
        /** May be null. */
        readonly "ElevationMaximum"?: (number) | null;
        /** May be null. */
        readonly "Grade"?: (number) | null;
        /** May be null. */
        readonly "EfficiencyFactor"?: (number) | null;
        /** May be null. */
        readonly "EnergyRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "SpeedPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "PowerBalanceRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerBalanceLeft"?: (unknown) | null;
        /** May be null. */
        readonly "VAM"?: (number) | null;
        /** May be null. */
        readonly "VAMWattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "WattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "VI"?: (number) | null;
    }) | null;
    /** May be null. */
    readonly "LapStats"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Name"?: (string) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StartTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "EndTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "ElapsedTimeMs"?: (number) | null;
        /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
        readonly "StoppedTimeMs"?: (number) | null;
        /** May be null. */
        readonly "Tss"?: (number) | null;
        /** May be null. */
        readonly "TssCalculationMethod"?: (string) | null;
        /** May be null. */
        readonly "IF"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMinimum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateMaximum"?: (number) | null;
        /** May be null. */
        readonly "HeartRateAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedAverage"?: (number) | null;
        /** May be null. */
        readonly "SpeedMaximum"?: (number) | null;
        /** May be null. */
        readonly "SpeedMinimum"?: (number) | null;
        /** May be null. */
        readonly "NormalizedSpeed"?: (unknown) | null;
        /** May be null. */
        readonly "NormalizedPower"?: (number) | null;
        /** May be null. */
        readonly "PowerAverage"?: (number) | null;
        /** May be null. */
        readonly "PowerMaximum"?: (number) | null;
        /** May be null. */
        readonly "PowerMinimum"?: (number) | null;
        /** May be null. */
        readonly "TorqueAverage"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMaximum"?: (unknown) | null;
        /** May be null. */
        readonly "TorqueMinimum"?: (unknown) | null;
        /** May be null. */
        readonly "TempMin"?: (number) | null;
        /** May be null. */
        readonly "TempAvg"?: (number) | null;
        /** May be null. */
        readonly "TempMax"?: (number) | null;
        /** May be null. */
        readonly "CadenceAverage"?: (number) | null;
        /** May be null. */
        readonly "CadenceMaximum"?: (number) | null;
        /** May be null. */
        readonly "CadenceMinimum"?: (number) | null;
        /** May be null. */
        readonly "Energy"?: (number) | null;
        /** May be null. */
        readonly "ElevationGain"?: (number) | null;
        /** May be null. */
        readonly "ElevationLoss"?: (number) | null;
        /** May be null. */
        readonly "ElevationMinimum"?: (number) | null;
        /** May be null. */
        readonly "ElevationAverage"?: (number) | null;
        /** May be null. */
        readonly "ElevationMaximum"?: (number) | null;
        /** May be null. */
        readonly "Grade"?: (number) | null;
        /** May be null. */
        readonly "EfficiencyFactor"?: (number) | null;
        /** May be null. */
        readonly "EnergyRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "SpeedPulseDecoupling"?: (number) | null;
        /** May be null. */
        readonly "PowerBalanceRight"?: (unknown) | null;
        /** May be null. */
        readonly "PowerBalanceLeft"?: (unknown) | null;
        /** May be null. */
        readonly "VAM"?: (number) | null;
        /** May be null. */
        readonly "VAMWattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "WattsPerKg"?: (number) | null;
        /** May be null. */
        readonly "VI"?: (number) | null;
    })[]) | null;
}) | null;
/** Native schema Response_strength. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_strength = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: ((string | number | `${bigint}`)) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "PrescribedDate"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "PrescribedStartTime"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartDateTime"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "CompletedDateTime"?: (string) | null;
    /** May be null. */
    readonly "CalendarId"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** May be null. */
    readonly "Instructions"?: (string) | null;
    /** May be null. */
    readonly "PrescribedDurationInSeconds"?: (unknown) | null;
    /** May be null. */
    readonly "ExecutedDurationInSeconds"?: (number) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "LastUpdatedAt"?: (string) | null;
    /** May be null. */
    readonly "Rpe"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Feel"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Blocks"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "Title"?: (string) | null;
        /** May be null. */
        readonly "BlockType"?: (string) | null;
        /** May be null. */
        readonly "Prescriptions"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "exercise"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "title"?: (string) | null;
                /** May be null. */
                readonly "videoUrl"?: (string) | null;
                /** May be null. */
                readonly "instructions"?: (string) | null;
            }) | null;
            /** May be null. */
            readonly "sets"?: (readonly ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "parameterValues"?: (readonly ({
                    readonly [field: string]: unknown;
                    /** May be null. */
                    readonly "parameter"?: (string) | null;
                    /** May be null. */
                    readonly "prescribedValue"?: (string) | null;
                    /** May be null. */
                    readonly "executedValue"?: (string) | null;
                })[]) | null;
                /** May be null. */
                readonly "isComplete"?: (boolean) | null;
            })[]) | null;
            /** May be null. */
            readonly "compliancePercent"?: (number) | null;
        })[]) | null;
        /** May be null. */
        readonly "isComplete"?: (boolean) | null;
        /** May be null. */
        readonly "compliancePercent"?: (number) | null;
    })[]) | null;
    /** May be null. */
    readonly "IsComplete"?: (boolean) | null;
    /** May be null. */
    readonly "CompliancePercent"?: (number) | null;
    /** May be null. */
    readonly "BlockType"?: (string) | null;
    /** May be null. */
    readonly "VideoUrl"?: (string) | null;
    /** May be null. */
    readonly "Parameter"?: (string) | null;
    /** May be null. */
    readonly "PrescribedValue"?: (string) | null;
    /** May be null. */
    readonly "ExecutedValue"?: (string) | null;
})[];
/** Native schema Response_planned. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_planned = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "AthleteId"?: (string) | null;
    /** May be null. */
    readonly "Title"?: (string) | null;
    /** May be null. */
    readonly "WorkoutDay"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimePlanned"?: (string) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
    /** May be null. */
    readonly "Structure"?: (string) | null;
};
/** Native schema Response_wod. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_wod = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "DistancePlanned"?: (number) | null;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "IFPlanned"?: (unknown) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "StartTimePlanned"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimePlanned"?: (number) | null;
    /** May be null. */
    readonly "TssPlanned"?: (number) | null;
    /** May be null. */
    readonly "WorkoutFileFormats"?: (readonly (string)[]) | null;
    /** May be null. */
    readonly "WorkoutType"?: (string) | null;
})[];
/** Native schema Response_structure. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_structure = {
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Structure"?: (readonly ({
        readonly [field: string]: unknown;
        /** May be null. */
        readonly "IntensityClass"?: (string) | null;
        /** May be null. */
        readonly "Name"?: (string) | null;
        /** May be null. */
        readonly "Length"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Unit"?: (string) | null;
            /** May be null. */
            readonly "Value"?: (number) | null;
        }) | null;
        /** May be null. */
        readonly "Type"?: (string) | null;
        /** May be null. */
        readonly "IntensityTarget"?: ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "Unit"?: (string) | null;
            /** May be null. */
            readonly "Value"?: (number) | null;
            /** May be null. */
            readonly "MinValue"?: (number) | null;
            /** May be null. */
            readonly "MaxValue"?: (number) | null;
        }) | null;
        /** May be null. */
        readonly "Steps"?: (readonly ({
            readonly [field: string]: unknown;
            /** May be null. */
            readonly "IntensityClass"?: (string) | null;
            /** May be null. */
            readonly "Name"?: (string) | null;
            /** May be null. */
            readonly "Length"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Unit"?: (string) | null;
                /** May be null. */
                readonly "Value"?: (number) | null;
            }) | null;
            /** May be null. */
            readonly "Type"?: (string) | null;
            /** May be null. */
            readonly "IntensityTarget"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Unit"?: (string) | null;
                /** May be null. */
                readonly "Value"?: (number) | null;
            }) | null;
            /** May be null. */
            readonly "CadenceTarget"?: ({
                readonly [field: string]: unknown;
                /** May be null. */
                readonly "Unit"?: (string) | null;
                /** May be null. */
                readonly "MinValue"?: (number) | null;
                /** May be null. */
                readonly "MaxValue"?: (number) | null;
            }) | null;
        })[]) | null;
        /** May be null. */
        readonly "OpenDuration"?: (boolean) | null;
    })[]) | null;
};
/** Native schema Response_metrics. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_metrics = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "MetricId"?: (string) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "DateTime"?: (string) | null;
    /** May be null. */
    readonly "UploadClient"?: (string) | null;
    /** May be null. */
    readonly "Appetite"?: (string) | null;
    /** May be null. */
    readonly "BloodGlucose"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "BMI"?: (number) | null;
    /** May be null. */
    readonly "BMR"?: (number) | null;
    /** May be null. */
    readonly "Diastolic"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Fatigue"?: (string) | null;
    /** May be null. */
    readonly "HRV"?: (number) | null;
    /** May be null. */
    readonly "HydrationLevel"?: (string) | null;
    /** May be null. */
    readonly "Injury"?: (string) | null;
    /** May be null. */
    readonly "InsulinUnits"?: (number) | null;
    /** May be null. */
    readonly "InsulinType"?: (string) | null;
    /** May be null. */
    readonly "Menstruation"?: (string) | null;
    /** May be null. */
    readonly "Mood"?: (string) | null;
    /** May be null. */
    readonly "Motivation"?: (string) | null;
    /** May be null. */
    readonly "MuscleMass"?: (number) | null;
    /** May be null. */
    readonly "Notes"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "NumberTimesWoken"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "OverallFeeling"?: (string) | null;
    /** Documented units/context: percent. May be null. */
    readonly "PercentFat"?: (number) | null;
    /** Documented units/context: bpm. May be null. */
    readonly "Pulse"?: (number | `${bigint}`) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "RestwiseScore"?: (string) | null;
    /** May be null. */
    readonly "RMR"?: (number) | null;
    /** May be null. */
    readonly "Sickness"?: (string) | null;
    /** May be null. */
    readonly "SkinFold"?: (number) | null;
    /** May be null. */
    readonly "SleepElevationInMeters"?: (number) | null;
    /** Documented units/context: hour. May be null. */
    readonly "SleepHours"?: (number) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "SleepQuality"?: (string) | null;
    /** May be null. */
    readonly "Soreness"?: (string) | null;
    /** Documented units/context: percent. May be null. */
    readonly "SPO2"?: (number) | null;
    /** May be null. */
    readonly "Steps"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Stress"?: (string) | null;
    /** May be null. */
    readonly "Systolic"?: (number | `${bigint}`) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInDeepSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInLightSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInRemSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimeAwake"?: (number) | null;
    /** May be null. */
    readonly "UrineColor"?: (string) | null;
    /** May be null. */
    readonly "WaterConsumption"?: (number) | null;
    /** Documented units/context: percent. May be null. */
    readonly "WaterPercent"?: (number) | null;
    /** May be null. */
    readonly "WeightInKilograms"?: (number) | null;
    /** May be null. */
    readonly "YesterdaysTraining"?: (string) | null;
})[];
/** Native schema Response_athleteMetrics. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_athleteMetrics = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "MetricId"?: (string) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "DateTime"?: (string) | null;
    /** May be null. */
    readonly "UploadClient"?: (string) | null;
    /** May be null. */
    readonly "Appetite"?: (string) | null;
    /** May be null. */
    readonly "BloodGlucose"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "BMI"?: (number) | null;
    /** May be null. */
    readonly "BMR"?: (number) | null;
    /** May be null. */
    readonly "Diastolic"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Fatigue"?: (string) | null;
    /** May be null. */
    readonly "HRV"?: (number) | null;
    /** May be null. */
    readonly "HydrationLevel"?: (string) | null;
    /** May be null. */
    readonly "Injury"?: (string) | null;
    /** May be null. */
    readonly "InsulinUnits"?: (number) | null;
    /** May be null. */
    readonly "InsulinType"?: (string) | null;
    /** May be null. */
    readonly "Menstruation"?: (string) | null;
    /** May be null. */
    readonly "Mood"?: (string) | null;
    /** May be null. */
    readonly "Motivation"?: (string) | null;
    /** May be null. */
    readonly "MuscleMass"?: (number) | null;
    /** May be null. */
    readonly "Notes"?: (string) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "NumberTimesWoken"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "OverallFeeling"?: (string) | null;
    /** Documented units/context: percent. May be null. */
    readonly "PercentFat"?: (number) | null;
    /** Documented units/context: bpm. May be null. */
    readonly "Pulse"?: (number | `${bigint}`) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "RestwiseScore"?: (string) | null;
    /** May be null. */
    readonly "RMR"?: (number) | null;
    /** May be null. */
    readonly "Sickness"?: (string) | null;
    /** May be null. */
    readonly "SkinFold"?: (number) | null;
    /** May be null. */
    readonly "SleepElevationInMeters"?: (number) | null;
    /** Documented units/context: hour. May be null. */
    readonly "SleepHours"?: (number) | null;
    /** Source-defined status/quality/score; not a cross-device clinical scale. May be null. */
    readonly "SleepQuality"?: (string) | null;
    /** May be null. */
    readonly "Soreness"?: (string) | null;
    /** Documented units/context: percent. May be null. */
    readonly "SPO2"?: (number) | null;
    /** May be null. */
    readonly "Steps"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "Stress"?: (string) | null;
    /** May be null. */
    readonly "Systolic"?: (number | `${bigint}`) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInDeepSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInLightSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TimeInRemSleep"?: (number) | null;
    /** Documented units/context: hour. Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "TotalTimeAwake"?: (number) | null;
    /** May be null. */
    readonly "UrineColor"?: (string) | null;
    /** May be null. */
    readonly "WaterConsumption"?: (number) | null;
    /** Documented units/context: percent. May be null. */
    readonly "WaterPercent"?: (number) | null;
    /** May be null. */
    readonly "WeightInKilograms"?: (number) | null;
    /** May be null. */
    readonly "YesterdaysTraining"?: (string) | null;
})[];
/** Native schema Response_events. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_events = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "EventDate"?: (string) | null;
    /** May be null. */
    readonly "EventType"?: (string) | null;
    /** May be null. */
    readonly "Name"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "GoalType"?: (string) | null;
    /** May be null. */
    readonly "Unit"?: (string) | null;
})[];
/** Native schema Response_nextEvent. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_nextEvent = ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: (number | `${bigint}`) | null;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
    /** Preserve the source clock/offset; no UTC or sampling inference. May be null. */
    readonly "EventDate"?: (string) | null;
    /** May be null. */
    readonly "EventType"?: (string) | null;
    /** May be null. */
    readonly "Name"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "GoalType"?: (string) | null;
    /** May be null. */
    readonly "Unit"?: (string) | null;
}) | null;
/** Native schema Response_routes. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_routes = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "Id"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "FileHash"?: (string) | null;
    /** May be null. */
    readonly "IsDefault"?: (boolean) | null;
    /** May be null. */
    readonly "WarningMessage"?: (string) | null;
    /** May be null. */
    readonly "OwnerPersonId"?: ((number | number | `${bigint}`)) | null;
    /** May be null. */
    readonly "Name"?: (string) | null;
    /** May be null. */
    readonly "FileName"?: (string) | null;
    /** May be null. */
    readonly "Description"?: (string) | null;
    /** May be null. */
    readonly "ApplyCorrections"?: (boolean) | null;
})[];
/** Native schema Response_subscriptions. @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
export type TrainingPeaksWireResponse_subscriptions = readonly ({
    readonly [field: string]: unknown;
    /** May be null. */
    readonly "AthleteId"?: (number | `${bigint}`) | null;
})[];
/** Complete named-schema catalog; selecting a key retains that specific native shape. */
export interface TrainingPeaksWireModels {
    readonly "API_Endpoints": TrainingPeaksWireAPI_Endpoints;
    readonly "API_Response_Codes": TrainingPeaksWireAPI_Response_Codes;
    readonly "Athlete_Delete_Nutrition": TrainingPeaksWireAthlete_Delete_Nutrition;
    readonly "Athlete_Get_Availability": TrainingPeaksWireAthlete_Get_Availability;
    readonly "Athlete_Get_Nutrition": TrainingPeaksWireAthlete_Get_Nutrition;
    readonly "Athlete_Get_Profile": TrainingPeaksWireAthlete_Get_Profile;
    readonly "Athlete_Get_Zones_by_Type": TrainingPeaksWireAthlete_Get_Zones_by_Type;
    readonly "Athlete_Get_Zones": TrainingPeaksWireAthlete_Get_Zones;
    readonly "Athlete_Post_Nutrition": TrainingPeaksWireAthlete_Post_Nutrition;
    readonly "Athlete_Put_Nutrition": TrainingPeaksWireAthlete_Put_Nutrition;
    readonly "Coach_Get_Assistant_Athletes": TrainingPeaksWireCoach_Get_Assistant_Athletes;
    readonly "Coach_Get_Assistant": TrainingPeaksWireCoach_Get_Assistant;
    readonly "Coach_Get_Assistants": TrainingPeaksWireCoach_Get_Assistants;
    readonly "Coach_Get_Athlete_Zones_by_Type": TrainingPeaksWireCoach_Get_Athlete_Zones_by_Type;
    readonly "Coach_Get_Athlete_Zones": TrainingPeaksWireCoach_Get_Athlete_Zones;
    readonly "Coach_Get_Athletes": TrainingPeaksWireCoach_Get_Athletes;
    readonly "Coach_Get_Profile": TrainingPeaksWireCoach_Get_Profile;
    readonly "Contact_API_Partnerships_Team": TrainingPeaksWireContact_API_Partnerships_Team;
    readonly "Event_Create": TrainingPeaksWireEvent_Create;
    readonly "Event_Get_By_Date": TrainingPeaksWireEvent_Get_By_Date;
    readonly "Event_Get_Next": TrainingPeaksWireEvent_Get_Next;
    readonly "Event_Object": TrainingPeaksWireEvent_Object;
    readonly "File_Upload_Asynchronous": TrainingPeaksWireFile_Upload_Asynchronous;
    readonly "File_Upload_Synchronous": TrainingPeaksWireFile_Upload_Synchronous;
    readonly "File_Upload": TrainingPeaksWireFile_Upload;
    readonly "Frequently_Asked_Questions": TrainingPeaksWireFrequently_Asked_Questions;
    readonly "Home": TrainingPeaksWireHome;
    readonly "Image_Assets": TrainingPeaksWireImage_Assets;
    readonly "Info_Version": TrainingPeaksWireInfo_Version;
    readonly "Maintenance_and_Outages": TrainingPeaksWireMaintenance_and_Outages;
    readonly "Metrics_Create": TrainingPeaksWireMetrics_Create;
    readonly "Metrics_Get_Athlete_Metrics": TrainingPeaksWireMetrics_Get_Athlete_Metrics;
    readonly "Metrics_Get_By_Date_Range": TrainingPeaksWireMetrics_Get_By_Date_Range;
    readonly "Metrics_Get": TrainingPeaksWireMetrics_Get;
    readonly "Metrics_Object": TrainingPeaksWireMetrics_Object;
    readonly "OAuth": TrainingPeaksWireOAuth;
    readonly "Planned_Workouts_Get": TrainingPeaksWirePlanned_Workouts_Get;
    readonly "Post_Workout_Comment_Create": TrainingPeaksWirePost_Workout_Comment_Create;
    readonly "Pre_Production_Validation": TrainingPeaksWirePre_Production_Validation;
    readonly "Premium_vs_Basic_Athlete": TrainingPeaksWirePremium_vs_Basic_Athlete;
    readonly "Routes_Get": TrainingPeaksWireRoutes_Get;
    readonly "Routes_Object": TrainingPeaksWireRoutes_Object;
    readonly "Routes_Post": TrainingPeaksWireRoutes_Post;
    readonly "Strength_Workouts_Get": TrainingPeaksWireStrength_Workouts_Get;
    readonly "Strength_Workouts_Object": TrainingPeaksWireStrength_Workouts_Object;
    readonly "Uploaded_Workout_File_Data": TrainingPeaksWireUploaded_Workout_File_Data;
    readonly "v2_Metrics_Create": TrainingPeaksWirev2_Metrics_Create;
    readonly "v2_Metrics_Get_Athlete_Metrics": TrainingPeaksWirev2_Metrics_Get_Athlete_Metrics;
    readonly "v2_Metrics_Get_By_Date_Range": TrainingPeaksWirev2_Metrics_Get_By_Date_Range;
    readonly "v2_Metrics_Object": TrainingPeaksWirev2_Metrics_Object;
    readonly "V4_File_Upload": TrainingPeaksWireV4_File_Upload;
    readonly "Webhook_Create_Subscription": TrainingPeaksWireWebhook_Create_Subscription;
    readonly "Webhook_Delete_Subscription": TrainingPeaksWireWebhook_Delete_Subscription;
    readonly "Webhook_Get_Subscriptions": TrainingPeaksWireWebhook_Get_Subscriptions;
    readonly "Webhook_Update_Subscription": TrainingPeaksWireWebhook_Update_Subscription;
    readonly "Workout_ID_Changes": TrainingPeaksWireWorkout_ID_Changes;
    readonly "Workout_Of_The_Day_Get_File": TrainingPeaksWireWorkout_Of_The_Day_Get_File;
    readonly "Workout_Of_The_Day_Get": TrainingPeaksWireWorkout_Of_The_Day_Get;
    readonly "Workout_Of_The_Day_Structured_Workout_File": TrainingPeaksWireWorkout_Of_The_Day_Structured_Workout_File;
    readonly "Workout_Structure_Object": TrainingPeaksWireWorkout_Structure_Object;
    readonly "WorkoutDay_and_StartTime_overrides": TrainingPeaksWireWorkoutDay_and_StartTime_overrides;
    readonly "Workouts_Create": TrainingPeaksWireWorkouts_Create;
    readonly "Workouts_Delete_Athlete_Workouts_By_Id": TrainingPeaksWireWorkouts_Delete_Athlete_Workouts_By_Id;
    readonly "Workouts_Delete": TrainingPeaksWireWorkouts_Delete;
    readonly "Workouts_Get_Athlete_Changes": TrainingPeaksWireWorkouts_Get_Athlete_Changes;
    readonly "Workouts_Get_Athlete_Details": TrainingPeaksWireWorkouts_Get_Athlete_Details;
    readonly "Workouts_Get_Athlete_Mean_Max_Data": TrainingPeaksWireWorkouts_Get_Athlete_Mean_Max_Data;
    readonly "Workouts_Get_Athlete_Time_in_Zones": TrainingPeaksWireWorkouts_Get_Athlete_Time_in_Zones;
    readonly "Workouts_Get_Athlete_Workouts_By_Id": TrainingPeaksWireWorkouts_Get_Athlete_Workouts_By_Id;
    readonly "Workouts_Get_Athlete_Workouts": TrainingPeaksWireWorkouts_Get_Athlete_Workouts;
    readonly "Workouts_Get_By_Id": TrainingPeaksWireWorkouts_Get_By_Id;
    readonly "Workouts_Get_Changed_For_Athlete": TrainingPeaksWireWorkouts_Get_Changed_For_Athlete;
    readonly "Workouts_Get_Changed": TrainingPeaksWireWorkouts_Get_Changed;
    readonly "Workouts_Get_Changes": TrainingPeaksWireWorkouts_Get_Changes;
    readonly "Workouts_Get_Details": TrainingPeaksWireWorkouts_Get_Details;
    readonly "Workouts_Get_Mean_Max_Data": TrainingPeaksWireWorkouts_Get_Mean_Max_Data;
    readonly "Workouts_Get_Time_in_Zones": TrainingPeaksWireWorkouts_Get_Time_in_Zones;
    readonly "Workouts_Get": TrainingPeaksWireWorkouts_Get;
    readonly "Workouts_Object": TrainingPeaksWireWorkouts_Object;
    readonly "Workouts_Update": TrainingPeaksWireWorkouts_Update;
    readonly "_Footer": TrainingPeaksWire_Footer;
    readonly "_Sidebar": TrainingPeaksWire_Sidebar;
    readonly "Response_version": TrainingPeaksWireResponse_version;
    readonly "Response_athleteProfile": TrainingPeaksWireResponse_athleteProfile;
    readonly "Response_athleteZones": TrainingPeaksWireResponse_athleteZones;
    readonly "Response_athleteZonesByType": TrainingPeaksWireResponse_athleteZonesByType;
    readonly "Response_coachProfile": TrainingPeaksWireResponse_coachProfile;
    readonly "Response_coachAthletes": TrainingPeaksWireResponse_coachAthletes;
    readonly "Response_coachAthleteZones": TrainingPeaksWireResponse_coachAthleteZones;
    readonly "Response_coachAthleteZonesByType": TrainingPeaksWireResponse_coachAthleteZonesByType;
    readonly "Response_coachAssistants": TrainingPeaksWireResponse_coachAssistants;
    readonly "Response_coachAssistant": TrainingPeaksWireResponse_coachAssistant;
    readonly "Response_coachAssistantAthletes": TrainingPeaksWireResponse_coachAssistantAthletes;
    readonly "Response_availability": TrainingPeaksWireResponse_availability;
    readonly "Response_nutrition": TrainingPeaksWireResponse_nutrition;
    readonly "Response_workouts": TrainingPeaksWireResponse_workouts;
    readonly "Response_athleteWorkouts": TrainingPeaksWireResponse_athleteWorkouts;
    readonly "Response_changedWorkouts": TrainingPeaksWireResponse_changedWorkouts;
    readonly "Response_athleteChangedWorkouts": TrainingPeaksWireResponse_athleteChangedWorkouts;
    readonly "Response_workout": TrainingPeaksWireResponse_workout;
    readonly "Response_athleteWorkout": TrainingPeaksWireResponse_athleteWorkout;
    readonly "Response_meanMaxes": TrainingPeaksWireResponse_meanMaxes;
    readonly "Response_athleteMeanMaxes": TrainingPeaksWireResponse_athleteMeanMaxes;
    readonly "Response_timeInZones": TrainingPeaksWireResponse_timeInZones;
    readonly "Response_athleteTimeInZones": TrainingPeaksWireResponse_athleteTimeInZones;
    readonly "Response_details": TrainingPeaksWireResponse_details;
    readonly "Response_athleteDetails": TrainingPeaksWireResponse_athleteDetails;
    readonly "Response_strength": TrainingPeaksWireResponse_strength;
    readonly "Response_planned": TrainingPeaksWireResponse_planned;
    readonly "Response_wod": TrainingPeaksWireResponse_wod;
    readonly "Response_structure": TrainingPeaksWireResponse_structure;
    readonly "Response_metrics": TrainingPeaksWireResponse_metrics;
    readonly "Response_athleteMetrics": TrainingPeaksWireResponse_athleteMetrics;
    readonly "Response_events": TrainingPeaksWireResponse_events;
    readonly "Response_nextEvent": TrainingPeaksWireResponse_nextEvent;
    readonly "Response_routes": TrainingPeaksWireResponse_routes;
    readonly "Response_subscriptions": TrainingPeaksWireResponse_subscriptions;
}
/** Published response shapes, including operations not implemented by this package. This catalog does not grant access or add callable routes. */
export interface TrainingPeaksWireResponses {
    /** GET /version; preserve native fields. */
    readonly "version": TrainingPeaksWireResponse_version;
    /** GET /athleteProfile; preserve native fields. */
    readonly "athleteProfile": TrainingPeaksWireResponse_athleteProfile;
    /** GET /athleteZones; preserve native fields. */
    readonly "athleteZones": TrainingPeaksWireResponse_athleteZones;
    /** GET /athleteZonesByType; preserve native fields. */
    readonly "athleteZonesByType": TrainingPeaksWireResponse_athleteZonesByType;
    /** GET /coachProfile; preserve native fields. */
    readonly "coachProfile": TrainingPeaksWireResponse_coachProfile;
    /** GET /coachAthletes; preserve native fields. */
    readonly "coachAthletes": TrainingPeaksWireResponse_coachAthletes;
    /** GET /coachAthleteZones; preserve native fields. */
    readonly "coachAthleteZones": TrainingPeaksWireResponse_coachAthleteZones;
    /** GET /coachAthleteZonesByType; preserve native fields. */
    readonly "coachAthleteZonesByType": TrainingPeaksWireResponse_coachAthleteZonesByType;
    /** GET /coachAssistants; preserve native fields. */
    readonly "coachAssistants": TrainingPeaksWireResponse_coachAssistants;
    /** GET /coachAssistant; preserve native fields. */
    readonly "coachAssistant": TrainingPeaksWireResponse_coachAssistant;
    /** GET /coachAssistantAthletes; preserve native fields. */
    readonly "coachAssistantAthletes": TrainingPeaksWireResponse_coachAssistantAthletes;
    /** GET /availability; preserve native fields. */
    readonly "availability": TrainingPeaksWireResponse_availability;
    /** GET /nutrition; preserve native fields. */
    readonly "nutrition": TrainingPeaksWireResponse_nutrition;
    /** GET /workouts; preserve native fields. */
    readonly "workouts": TrainingPeaksWireResponse_workouts;
    /** GET /athleteWorkouts; preserve native fields. */
    readonly "athleteWorkouts": TrainingPeaksWireResponse_athleteWorkouts;
    /** GET /changedWorkouts; preserve native fields. */
    readonly "changedWorkouts": TrainingPeaksWireResponse_changedWorkouts;
    /** GET /athleteChangedWorkouts; preserve native fields. */
    readonly "athleteChangedWorkouts": TrainingPeaksWireResponse_athleteChangedWorkouts;
    /** GET /workout; preserve native fields. */
    readonly "workout": TrainingPeaksWireResponse_workout;
    /** GET /athleteWorkout; preserve native fields. */
    readonly "athleteWorkout": TrainingPeaksWireResponse_athleteWorkout;
    /** GET /meanMaxes; preserve native fields. */
    readonly "meanMaxes": TrainingPeaksWireResponse_meanMaxes;
    /** GET /athleteMeanMaxes; preserve native fields. */
    readonly "athleteMeanMaxes": TrainingPeaksWireResponse_athleteMeanMaxes;
    /** GET /timeInZones; preserve native fields. */
    readonly "timeInZones": TrainingPeaksWireResponse_timeInZones;
    /** GET /athleteTimeInZones; preserve native fields. */
    readonly "athleteTimeInZones": TrainingPeaksWireResponse_athleteTimeInZones;
    /** GET /details; preserve native fields. */
    readonly "details": TrainingPeaksWireResponse_details;
    /** GET /athleteDetails; preserve native fields. */
    readonly "athleteDetails": TrainingPeaksWireResponse_athleteDetails;
    /** GET /strength; preserve native fields. */
    readonly "strength": TrainingPeaksWireResponse_strength;
    /** GET /planned; preserve native fields. */
    readonly "planned": TrainingPeaksWireResponse_planned;
    /** GET /wod; preserve native fields. */
    readonly "wod": TrainingPeaksWireResponse_wod;
    /** GET /structure; preserve native fields. */
    readonly "structure": TrainingPeaksWireResponse_structure;
    /** GET /metrics; preserve native fields. */
    readonly "metrics": TrainingPeaksWireResponse_metrics;
    /** GET /athleteMetrics; preserve native fields. */
    readonly "athleteMetrics": TrainingPeaksWireResponse_athleteMetrics;
    /** GET /events; preserve native fields. */
    readonly "events": TrainingPeaksWireResponse_events;
    /** GET /nextEvent; preserve native fields. */
    readonly "nextEvent": TrainingPeaksWireResponse_nextEvent;
    /** GET /routes; preserve native fields. */
    readonly "routes": TrainingPeaksWireResponse_routes;
    /** GET /subscriptions; preserve native fields. */
    readonly "subscriptions": TrainingPeaksWireResponse_subscriptions;
}
/** Expected GET response indexed by the exact documented path template; no runtime route registration. */
export interface TrainingPeaksWireGetResponses {
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/version": TrainingPeaksWireResponses["version"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/athleteProfile": TrainingPeaksWireResponses["athleteProfile"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/athleteZones": TrainingPeaksWireResponses["athleteZones"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/athleteZonesByType": TrainingPeaksWireResponses["athleteZonesByType"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/coachProfile": TrainingPeaksWireResponses["coachProfile"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/coachAthletes": TrainingPeaksWireResponses["coachAthletes"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/coachAthleteZones": TrainingPeaksWireResponses["coachAthleteZones"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/coachAthleteZonesByType": TrainingPeaksWireResponses["coachAthleteZonesByType"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/coachAssistants": TrainingPeaksWireResponses["coachAssistants"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/coachAssistant": TrainingPeaksWireResponses["coachAssistant"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/coachAssistantAthletes": TrainingPeaksWireResponses["coachAssistantAthletes"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/availability": TrainingPeaksWireResponses["availability"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/nutrition": TrainingPeaksWireResponses["nutrition"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/workouts": TrainingPeaksWireResponses["workouts"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/athleteWorkouts": TrainingPeaksWireResponses["athleteWorkouts"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/changedWorkouts": TrainingPeaksWireResponses["changedWorkouts"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/athleteChangedWorkouts": TrainingPeaksWireResponses["athleteChangedWorkouts"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/workout": TrainingPeaksWireResponses["workout"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/athleteWorkout": TrainingPeaksWireResponses["athleteWorkout"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/meanMaxes": TrainingPeaksWireResponses["meanMaxes"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/athleteMeanMaxes": TrainingPeaksWireResponses["athleteMeanMaxes"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/timeInZones": TrainingPeaksWireResponses["timeInZones"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/athleteTimeInZones": TrainingPeaksWireResponses["athleteTimeInZones"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/details": TrainingPeaksWireResponses["details"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/athleteDetails": TrainingPeaksWireResponses["athleteDetails"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/strength": TrainingPeaksWireResponses["strength"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/planned": TrainingPeaksWireResponses["planned"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/wod": TrainingPeaksWireResponses["wod"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/structure": TrainingPeaksWireResponses["structure"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/metrics": TrainingPeaksWireResponses["metrics"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/athleteMetrics": TrainingPeaksWireResponses["athleteMetrics"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/events": TrainingPeaksWireResponses["events"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/nextEvent": TrainingPeaksWireResponses["nextEvent"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/routes": TrainingPeaksWireResponses["routes"];
    /** @see https://github.com/TrainingPeaks/PartnersAPI/wiki */
    readonly "/subscriptions": TrainingPeaksWireResponses["subscriptions"];
}
