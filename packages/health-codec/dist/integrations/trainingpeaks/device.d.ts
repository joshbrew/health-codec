import type { createTrainingPeaksDataClient } from './cloud/trainingpeaks.js';
/** TrainingPeaks selected-athlete session; coach roster/host authorization and Premium restrictions remain enforced by the native client. */
export declare function trainingPeaksDevice(client: ReturnType<typeof createTrainingPeaksDataClient>): Readonly<{
    id: string;
    transport: 'cloud';
    api: Readonly<{
        read: <K extends import("./cloud/trainingpeaks-routes.js").TrainingPeaksOperation>(operation: K, input: import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters[K]) => Promise<import("../../cloud/types.js").CloudSanitized<import("./cloud/expected-trainingpeaks.js").TrainingPeaksWireResponses[K], 'webhookurl' | 'access_token' | 'refresh_token' | 'client_secret' | 'authorization' | 'password' | 'token'> & import("../../cloud/types.js").Json>;
        identity: () => Promise<{
            [k: string]: import("../../cloud/types.js").Json;
        }>;
        profile: () => Promise<{
            [k: string]: import("../../cloud/types.js").Json;
        }>;
        zones: (zoneType?: 'heartrate' | 'speed' | 'power') => Promise<{
            readonly [x: string]: unknown;
            readonly SpeedZones?: ({
                readonly [field: string]: unknown;
                readonly "Default"?: ({
                    readonly [field: string]: unknown;
                    readonly "Zones"?: (readonly ({
                        readonly [field: string]: unknown;
                        readonly "Label"?: (string) | null;
                        readonly "Maximum"?: (number) | null;
                        readonly "Minimum"?: (number) | null;
                    })[]) | null;
                    readonly "Threshold"?: (number) | null;
                    readonly "WorkoutType"?: (string) | null;
                }) | null;
                readonly "Swim"?: ({
                    readonly [field: string]: unknown;
                    readonly "Zones"?: (readonly ({
                        readonly [field: string]: unknown;
                        readonly "Label"?: (string) | null;
                        readonly "Maximum"?: (number) | null;
                        readonly "Minimum"?: (number) | null;
                    })[]) | null;
                    readonly "Threshold"?: (number) | null;
                    readonly "WorkoutType"?: (string) | null;
                }) | null;
                readonly "Run"?: ({
                    readonly [field: string]: unknown;
                    readonly "Zones"?: (readonly ({
                        readonly [field: string]: unknown;
                        readonly "Label"?: (string) | null;
                        readonly "Maximum"?: (number) | null;
                        readonly "Minimum"?: (number) | null;
                    })[]) | null;
                    readonly "Threshold"?: (number) | null;
                    readonly "WorkoutType"?: (string) | null;
                }) | null;
            }) | null;
        } & import("../../cloud/types.js").Json>;
        workouts: Readonly<{
            list: (p: import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['workouts']) => Promise<readonly {
                readonly [x: string]: unknown;
                readonly AthleteId?: ((number | number | `${bigint}`)) | null;
                readonly CadenceAverage?: ((number | number | `${bigint}`)) | null;
                readonly CadenceMaximum?: ((number | number | `${bigint}`)) | null;
                readonly Calories?: ((number | number | `${bigint}`)) | null;
                readonly Completed?: (boolean) | null;
                readonly Distance?: (number) | null;
                readonly ElevationAverage?: (number) | null;
                readonly ElevationGain?: (number) | null;
                readonly ElevationLoss?: (number) | null;
                readonly ElevationMaximum?: (number) | null;
                readonly ElevationMinimum?: (number) | null;
                readonly Energy?: (number) | null;
                readonly HeartRateAverage?: ((number | number | `${bigint}`)) | null;
                readonly HeartRateMaximum?: ((number | number | `${bigint}`)) | null;
                readonly HeartRateMinimum?: ((number | number | `${bigint}`)) | null;
                readonly IF?: (number) | null;
                readonly Id?: (number | `${bigint}`) | null;
                readonly NormalizedPower?: (number) | null;
                readonly PowerAverage?: ((number | number | `${bigint}`)) | null;
                readonly PowerMaximum?: ((number | number | `${bigint}`)) | null;
                readonly StartTime?: (string) | null;
                readonly TempAvg?: (number) | null;
                readonly TempMax?: (number) | null;
                readonly TempMin?: (number) | null;
                readonly TotalTime?: (number) | null;
                readonly TssActual?: (number) | null;
                readonly TssCalculationMethod?: (string) | null;
                readonly VelocityAverage?: (number) | null;
                readonly VelocityMaximum?: (number) | null;
                readonly WorkoutDay?: (string) | null;
                readonly WorkoutType?: (string) | null;
                readonly Description?: (string) | null;
                readonly DistancePlanned?: (number) | null;
                readonly LastModifiedDate?: (string) | null;
                readonly PreActivityComment?: (string) | null;
                readonly StartTimePlanned?: (string) | null;
                readonly Title?: (string) | null;
                readonly TotalTimePlanned?: (number) | null;
                readonly WorkoutFileFormats?: (string) | null;
                readonly Url?: (string) | null;
                readonly CaloriesPlanned?: (number | `${bigint}`) | null;
                readonly ElevationGainPlanned?: (number) | null;
                readonly EnergyPlanned?: (number) | null;
                readonly Feeling?: (number | `${bigint}`) | null;
                readonly IFPlanned?: (number) | null;
                readonly NormalizedSpeed?: (number) | null;
                readonly Rpe?: (number | `${bigint}`) | null;
                readonly Tags?: (string) | null;
                readonly TorqueAverage?: (number) | null;
                readonly TorqueMaximum?: (number) | null;
                readonly TssPlanned?: (number) | null;
                readonly VelocityPlanned?: (number) | null;
                readonly Hidden?: (boolean) | null;
                readonly Locked?: (boolean) | null;
            }[] & import("../../cloud/types.js").Json>;
            changed: (p: import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['changedWorkouts']) => Promise<{
                readonly [x: string]: unknown;
                readonly Deleted?: (readonly (number)[]) | null;
                readonly Modified?: (readonly ({
                    readonly [field: string]: unknown;
                    readonly "LastModifiedDate"?: (string) | null;
                    readonly "Id"?: (number | `${bigint}`) | null;
                    readonly "AthleteId"?: (number | `${bigint}`) | null;
                    readonly "WorkoutType"?: (string) | null;
                    readonly "Title"?: (unknown) | null;
                    readonly "WorkoutDay"?: (string) | null;
                })[]) | null;
            } & import("../../cloud/types.js").Json>;
            get: (workoutId: string | number) => Promise<{
                readonly [x: string]: unknown;
                readonly AthleteId?: ((number | number | `${bigint}`)) | null;
                readonly CadenceAverage?: ((number | number | `${bigint}`)) | null;
                readonly CadenceMaximum?: ((number | number | `${bigint}`)) | null;
                readonly Calories?: ((number | number | `${bigint}`)) | null;
                readonly Completed?: (boolean) | null;
                readonly Distance?: (number) | null;
                readonly ElevationAverage?: (number) | null;
                readonly ElevationGain?: (number) | null;
                readonly ElevationLoss?: (number) | null;
                readonly ElevationMaximum?: (number) | null;
                readonly ElevationMinimum?: (number) | null;
                readonly Energy?: (number) | null;
                readonly HeartRateAverage?: ((number | number | `${bigint}`)) | null;
                readonly HeartRateMaximum?: ((number | number | `${bigint}`)) | null;
                readonly HeartRateMinimum?: ((number | number | `${bigint}`)) | null;
                readonly IF?: (number) | null;
                readonly Id?: (number | `${bigint}`) | null;
                readonly NormalizedPower?: (number) | null;
                readonly PowerAverage?: ((number | number | `${bigint}`)) | null;
                readonly PowerMaximum?: ((number | number | `${bigint}`)) | null;
                readonly StartTime?: (string) | null;
                readonly TempAvg?: (number) | null;
                readonly TempMax?: (number) | null;
                readonly TempMin?: (number) | null;
                readonly TotalTime?: (number) | null;
                readonly TssActual?: (number) | null;
                readonly TssCalculationMethod?: (string) | null;
                readonly VelocityAverage?: (number) | null;
                readonly VelocityMaximum?: (number) | null;
                readonly WorkoutDay?: (string) | null;
                readonly WorkoutType?: (string) | null;
                readonly Description?: (string) | null;
                readonly DistancePlanned?: (number) | null;
                readonly LastModifiedDate?: (string) | null;
                readonly PreActivityComment?: (string) | null;
                readonly StartTimePlanned?: (string) | null;
                readonly Title?: (string) | null;
                readonly TotalTimePlanned?: (number) | null;
                readonly WorkoutFileFormats?: (string) | null;
                readonly Url?: (string) | null;
                readonly CaloriesPlanned?: (number | `${bigint}`) | null;
                readonly ElevationGainPlanned?: (number) | null;
                readonly EnergyPlanned?: (number) | null;
                readonly Feeling?: (number | `${bigint}`) | null;
                readonly IFPlanned?: (number) | null;
                readonly NormalizedSpeed?: (number) | null;
                readonly Rpe?: (number | `${bigint}`) | null;
                readonly Tags?: (string) | null;
                readonly TorqueAverage?: (number) | null;
                readonly TorqueMaximum?: (number) | null;
                readonly TssPlanned?: (number) | null;
                readonly VelocityPlanned?: (number) | null;
                readonly Hidden?: (boolean) | null;
                readonly Locked?: (boolean) | null;
            } & import("../../cloud/types.js").Json>;
            details: (workoutId: string | number) => Promise<({
                readonly [x: string]: unknown;
                readonly WorkoutId?: (number | `${bigint}`) | null;
                readonly WorkoutChannels?: ({
                    readonly [field: string]: unknown;
                    readonly "Channels"?: (readonly (string)[]) | null;
                    readonly "Data"?: (readonly ({
                        readonly [field: string]: unknown;
                        readonly "Event"?: (string) | null;
                        readonly "MillisecondOffset"?: (number) | null;
                        readonly "Values"?: (readonly (number)[]) | null;
                    })[]) | null;
                }) | null;
                readonly SwimStats?: ({
                    readonly [field: string]: unknown;
                    readonly "PoolLength"?: (number) | null;
                    readonly "PoolLengthUnit"?: (string) | null;
                    readonly "Lengths"?: (readonly ({
                        readonly [field: string]: unknown;
                        readonly "Id"?: (number | `${bigint}`) | null;
                        readonly "StartTimeMs"?: (number) | null;
                        readonly "EndTimeMs"?: (number) | null;
                        readonly "StartDistance"?: (number) | null;
                        readonly "TotalElapsedTime"?: (number) | null;
                        readonly "TotalTimerTime"?: (number) | null;
                        readonly "TotalStrokes"?: (number) | null;
                        readonly "SpeedAverage"?: (number) | null;
                        readonly "StrokeCount"?: (unknown) | null;
                        readonly "CadenceAverage"?: (number) | null;
                        readonly "SwimStroke"?: (string) | null;
                        readonly "SwimLengthType"?: (string) | null;
                        readonly "Swolf"?: (number) | null;
                        readonly "HeartRateAverage"?: (number) | null;
                    })[]) | null;
                    readonly "Stats"?: ({
                        readonly [field: string]: unknown;
                        readonly "StartLengthIndex"?: (number) | null;
                        readonly "EndLengthIndex"?: (number) | null;
                        readonly "StartTimeMs"?: (number) | null;
                        readonly "EndTimeMs"?: (number) | null;
                        readonly "ElapsedTimeMs"?: (number) | null;
                        readonly "MovingTimeMs"?: (number) | null;
                        readonly "StoppedTimeMs"?: (number) | null;
                        readonly "SwimStroke"?: (string) | null;
                        readonly "Distance"?: (number) | null;
                        readonly "DistanceNonDrill"?: (number) | null;
                        readonly "DistanceDrill"?: (number) | null;
                        readonly "PaceMinimum"?: (number) | null;
                        readonly "PaceMaximum"?: (number) | null;
                        readonly "PaceAverage"?: (number) | null;
                        readonly "TotalStrokes"?: (number) | null;
                        readonly "StrokeRateMinimum"?: (number) | null;
                        readonly "StrokeRateMaximum"?: (number) | null;
                        readonly "StrokeRateAverage"?: (number) | null;
                        readonly "StrokesPerLengthMinimum"?: (number) | null;
                        readonly "StrokesPerLengthMaximum"?: (number) | null;
                        readonly "StrokesPerLengthAverage"?: (number) | null;
                        readonly "SwolfAverage"?: (number) | null;
                        readonly "DistancePerStroke"?: (number) | null;
                        readonly "HeartRateMinimum"?: (number) | null;
                        readonly "HeartRateMaximum"?: (number) | null;
                        readonly "HeartRateAverage"?: (number) | null;
                    }) | null;
                }) | null;
                readonly WorkoutStats?: ({
                    readonly [field: string]: unknown;
                    readonly "Name"?: (string) | null;
                    readonly "StartTimeMs"?: (number) | null;
                    readonly "EndTimeMs"?: (number) | null;
                    readonly "ElapsedTimeMs"?: (number) | null;
                    readonly "StoppedTimeMs"?: (number) | null;
                    readonly "Tss"?: (number) | null;
                    readonly "TssCalculationMethod"?: (string) | null;
                    readonly "IF"?: (number) | null;
                    readonly "HeartRateMinimum"?: (number) | null;
                    readonly "HeartRateMaximum"?: (number) | null;
                    readonly "HeartRateAverage"?: (number) | null;
                    readonly "SpeedAverage"?: (number) | null;
                    readonly "SpeedMaximum"?: (number) | null;
                    readonly "SpeedMinimum"?: (number) | null;
                    readonly "NormalizedSpeed"?: (unknown) | null;
                    readonly "NormalizedPower"?: (number) | null;
                    readonly "PowerAverage"?: (number) | null;
                    readonly "PowerMaximum"?: (number) | null;
                    readonly "PowerMinimum"?: (number) | null;
                    readonly "TorqueAverage"?: (unknown) | null;
                    readonly "TorqueMaximum"?: (unknown) | null;
                    readonly "TorqueMinimum"?: (unknown) | null;
                    readonly "TempMin"?: (number) | null;
                    readonly "TempAvg"?: (number) | null;
                    readonly "TempMax"?: (number) | null;
                    readonly "CadenceAverage"?: (number) | null;
                    readonly "CadenceMaximum"?: (number) | null;
                    readonly "CadenceMinimum"?: (number) | null;
                    readonly "Energy"?: (number) | null;
                    readonly "ElevationGain"?: (number) | null;
                    readonly "ElevationLoss"?: (number) | null;
                    readonly "ElevationMinimum"?: (number) | null;
                    readonly "ElevationAverage"?: (number) | null;
                    readonly "ElevationMaximum"?: (number) | null;
                    readonly "Grade"?: (number) | null;
                    readonly "EfficiencyFactor"?: (number) | null;
                    readonly "EnergyRight"?: (unknown) | null;
                    readonly "PowerPulseDecoupling"?: (number) | null;
                    readonly "SpeedPulseDecoupling"?: (number) | null;
                    readonly "PowerBalanceRight"?: (unknown) | null;
                    readonly "PowerBalanceLeft"?: (unknown) | null;
                    readonly "VAM"?: (number) | null;
                    readonly "VAMWattsPerKg"?: (number) | null;
                    readonly "WattsPerKg"?: (number) | null;
                    readonly "VI"?: (number) | null;
                }) | null;
                readonly LapStats?: (readonly ({
                    readonly [field: string]: unknown;
                    readonly "Name"?: (string) | null;
                    readonly "StartTimeMs"?: (number) | null;
                    readonly "EndTimeMs"?: (number) | null;
                    readonly "ElapsedTimeMs"?: (number) | null;
                    readonly "StoppedTimeMs"?: (number) | null;
                    readonly "Tss"?: (number) | null;
                    readonly "TssCalculationMethod"?: (string) | null;
                    readonly "IF"?: (number) | null;
                    readonly "HeartRateMinimum"?: (number) | null;
                    readonly "HeartRateMaximum"?: (number) | null;
                    readonly "HeartRateAverage"?: (number) | null;
                    readonly "SpeedAverage"?: (number) | null;
                    readonly "SpeedMaximum"?: (number) | null;
                    readonly "SpeedMinimum"?: (number) | null;
                    readonly "NormalizedSpeed"?: (unknown) | null;
                    readonly "NormalizedPower"?: (number) | null;
                    readonly "PowerAverage"?: (number) | null;
                    readonly "PowerMaximum"?: (number) | null;
                    readonly "PowerMinimum"?: (number) | null;
                    readonly "TorqueAverage"?: (unknown) | null;
                    readonly "TorqueMaximum"?: (unknown) | null;
                    readonly "TorqueMinimum"?: (unknown) | null;
                    readonly "TempMin"?: (number) | null;
                    readonly "TempAvg"?: (number) | null;
                    readonly "TempMax"?: (number) | null;
                    readonly "CadenceAverage"?: (number) | null;
                    readonly "CadenceMaximum"?: (number) | null;
                    readonly "CadenceMinimum"?: (number) | null;
                    readonly "Energy"?: (number) | null;
                    readonly "ElevationGain"?: (number) | null;
                    readonly "ElevationLoss"?: (number) | null;
                    readonly "ElevationMinimum"?: (number) | null;
                    readonly "ElevationAverage"?: (number) | null;
                    readonly "ElevationMaximum"?: (number) | null;
                    readonly "Grade"?: (number) | null;
                    readonly "EfficiencyFactor"?: (number) | null;
                    readonly "EnergyRight"?: (unknown) | null;
                    readonly "PowerPulseDecoupling"?: (number) | null;
                    readonly "SpeedPulseDecoupling"?: (number) | null;
                    readonly "PowerBalanceRight"?: (unknown) | null;
                    readonly "PowerBalanceLeft"?: (unknown) | null;
                    readonly "VAM"?: (number) | null;
                    readonly "VAMWattsPerKg"?: (number) | null;
                    readonly "WattsPerKg"?: (number) | null;
                    readonly "VI"?: (number) | null;
                })[]) | null;
            } & (string | number | boolean | import("../../cloud/types.js").Json[] | {
                [key: string]: import("../../cloud/types.js").Json;
            })) | null>;
            meanMaxes: (workoutId: string | number) => Promise<({
                readonly [x: string]: unknown;
                readonly WorkoutId?: (number | `${bigint}`) | null;
                readonly MeanMaxHeartRates?: ({
                    readonly [field: string]: unknown;
                    readonly "MeanMaxes"?: ({
                        readonly [field: string]: unknown;
                        readonly "5Seconds"?: (number) | null;
                        readonly "10Seconds"?: (number) | null;
                        readonly "12Seconds"?: (number) | null;
                        readonly "20Seconds"?: (number) | null;
                        readonly "30Seconds"?: (number) | null;
                        readonly "1Minute"?: (number) | null;
                        readonly "2Minutes"?: (number) | null;
                        readonly "5Minutes"?: (number) | null;
                        readonly "6Minutes"?: (number) | null;
                        readonly "10Minutes"?: (number) | null;
                        readonly "12Minutes"?: (number) | null;
                        readonly "20Minutes"?: (number) | null;
                        readonly "30Minutes"?: (number) | null;
                        readonly "1Hour"?: (unknown) | null;
                        readonly "90Minutes"?: (unknown) | null;
                        readonly "3Hours"?: (unknown) | null;
                    }) | null;
                }) | null;
                readonly MeanMaxPowers?: ({
                    readonly [field: string]: unknown;
                    readonly "MeanMaxes"?: ({
                        readonly [field: string]: unknown;
                        readonly "5Seconds"?: (number) | null;
                        readonly "10Seconds"?: (number) | null;
                        readonly "12Seconds"?: (number) | null;
                        readonly "20Seconds"?: (number) | null;
                        readonly "30Seconds"?: (number) | null;
                        readonly "1Minute"?: (number) | null;
                        readonly "2Minutes"?: (number) | null;
                        readonly "5Minutes"?: (number) | null;
                        readonly "6Minutes"?: (number) | null;
                        readonly "10Minutes"?: (number) | null;
                        readonly "12Minutes"?: (number) | null;
                        readonly "20Minutes"?: (number) | null;
                        readonly "30Minutes"?: (number) | null;
                        readonly "1Hour"?: (number) | null;
                        readonly "90Minutes"?: (number) | null;
                        readonly "3Hours"?: (unknown) | null;
                    }) | null;
                }) | null;
                readonly MeanMaxCadences?: ({
                    readonly [field: string]: unknown;
                    readonly "MeanMaxes"?: ({
                        readonly [field: string]: unknown;
                        readonly "5Seconds"?: (number) | null;
                        readonly "10Seconds"?: (number) | null;
                        readonly "12Seconds"?: (number) | null;
                        readonly "20Seconds"?: (number) | null;
                        readonly "30Seconds"?: (number) | null;
                        readonly "1Minute"?: (number) | null;
                        readonly "2Minutes"?: (number) | null;
                        readonly "5Minutes"?: (number) | null;
                        readonly "6Minutes"?: (number) | null;
                        readonly "10Minutes"?: (number) | null;
                        readonly "12Minutes"?: (number) | null;
                        readonly "20Minutes"?: (number) | null;
                        readonly "30Minutes"?: (number) | null;
                        readonly "1Hour"?: (unknown) | null;
                        readonly "90Minutes"?: (unknown) | null;
                        readonly "3Hours"?: (unknown) | null;
                    }) | null;
                }) | null;
                readonly MeanMaxSpeeds?: ({
                    readonly [field: string]: unknown;
                    readonly "MeanMaxes"?: ({
                        readonly [field: string]: unknown;
                        readonly "5Seconds"?: (number) | null;
                        readonly "10Seconds"?: (number) | null;
                        readonly "12Seconds"?: (number) | null;
                        readonly "20Seconds"?: (number) | null;
                        readonly "30Seconds"?: (number) | null;
                        readonly "1Minute"?: (number) | null;
                        readonly "2Minutes"?: (number) | null;
                        readonly "5Minutes"?: (number) | null;
                        readonly "6Minutes"?: (number) | null;
                        readonly "10Minutes"?: (number) | null;
                        readonly "12Minutes"?: (number) | null;
                        readonly "20Minutes"?: (number) | null;
                        readonly "30Minutes"?: (number) | null;
                        readonly "1Hour"?: (unknown) | null;
                        readonly "90Minutes"?: (unknown) | null;
                        readonly "3Hours"?: (unknown) | null;
                    }) | null;
                }) | null;
                readonly MeanMaxSpeedsByDistance?: ({
                    readonly [field: string]: unknown;
                    readonly "MeanMaxes"?: ({
                        readonly [field: string]: unknown;
                        readonly "400Meter"?: (number) | null;
                        readonly "800Meter"?: (number) | null;
                        readonly "1Kilometer"?: (number) | null;
                        readonly "1600Meter"?: (number) | null;
                        readonly "1Mile"?: (number) | null;
                        readonly "5Kilometer"?: (number) | null;
                        readonly "5Mile"?: (number) | null;
                        readonly "10Kilometer"?: (unknown) | null;
                        readonly "15Kilometer"?: (unknown) | null;
                        readonly "10Mile"?: (unknown) | null;
                        readonly "HalfMarathon"?: (unknown) | null;
                        readonly "30Kilometer"?: (unknown) | null;
                        readonly "Marathon"?: (unknown) | null;
                        readonly "50Kilometer"?: (unknown) | null;
                        readonly "100Kilometer"?: (unknown) | null;
                        readonly "100Mile"?: (unknown) | null;
                    }) | null;
                }) | null;
            } & (string | number | boolean | import("../../cloud/types.js").Json[] | {
                [key: string]: import("../../cloud/types.js").Json;
            })) | null>;
            timeInZones: (workoutId: string | number) => Promise<({
                readonly [x: string]: unknown;
                readonly WorkoutId?: (number | `${bigint}`) | null;
                readonly TimeInHeartRateZones?: ({
                    readonly [field: string]: unknown;
                    readonly "TimeInZones"?: ({
                        readonly [field: string]: unknown;
                        readonly "0"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "1"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "2"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "3"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "4"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                    }) | null;
                    readonly "Maximum"?: (number) | null;
                    readonly "Threshold"?: (number) | null;
                    readonly "Resting"?: (number) | null;
                }) | null;
                readonly TimeInPowerZones?: ({
                    readonly [field: string]: unknown;
                    readonly "TimeInZones"?: ({
                        readonly [field: string]: unknown;
                        readonly "0"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "1"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "2"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "3"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "4"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "5"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                    }) | null;
                    readonly "Maximum"?: (number) | null;
                    readonly "Threshold"?: (number) | null;
                    readonly "Resting"?: (number) | null;
                }) | null;
                readonly TimeInSpeedZones?: ({
                    readonly [field: string]: unknown;
                    readonly "TimeInZones"?: ({
                        readonly [field: string]: unknown;
                        readonly "0"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "1"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "2"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "3"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "4"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "5"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                        readonly "6"?: ({
                            readonly [field: string]: unknown;
                            readonly "Seconds"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Label"?: (string) | null;
                        }) | null;
                    }) | null;
                    readonly "Maximum"?: (number) | null;
                    readonly "Threshold"?: (number) | null;
                    readonly "Resting"?: (number) | null;
                }) | null;
            } & (string | number | boolean | import("../../cloud/types.js").Json[] | {
                [key: string]: import("../../cloud/types.js").Json;
            })) | null>;
        }>;
        metrics: (p: import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['metrics']) => Promise<readonly {
            readonly [x: string]: unknown;
            readonly MetricId?: (string) | null;
            readonly AthleteId?: (number | `${bigint}`) | null;
            readonly DateTime?: (string) | null;
            readonly UploadClient?: (string) | null;
            readonly Appetite?: (string) | null;
            readonly BloodGlucose?: (number | `${bigint}`) | null;
            readonly BMI?: (number) | null;
            readonly BMR?: (number) | null;
            readonly Diastolic?: (number | `${bigint}`) | null;
            readonly Fatigue?: (string) | null;
            readonly HRV?: (number) | null;
            readonly HydrationLevel?: (string) | null;
            readonly Injury?: (string) | null;
            readonly InsulinUnits?: (number) | null;
            readonly InsulinType?: (string) | null;
            readonly Menstruation?: (string) | null;
            readonly Mood?: (string) | null;
            readonly Motivation?: (string) | null;
            readonly MuscleMass?: (number) | null;
            readonly Notes?: (string) | null;
            readonly NumberTimesWoken?: (number | `${bigint}`) | null;
            readonly OverallFeeling?: (string) | null;
            readonly PercentFat?: (number) | null;
            readonly Pulse?: (number | `${bigint}`) | null;
            readonly RestwiseScore?: (string) | null;
            readonly RMR?: (number) | null;
            readonly Sickness?: (string) | null;
            readonly SkinFold?: (number) | null;
            readonly SleepElevationInMeters?: (number) | null;
            readonly SleepHours?: (number) | null;
            readonly SleepQuality?: (string) | null;
            readonly Soreness?: (string) | null;
            readonly SPO2?: (number) | null;
            readonly Steps?: (number | `${bigint}`) | null;
            readonly Stress?: (string) | null;
            readonly Systolic?: (number | `${bigint}`) | null;
            readonly TimeInDeepSleep?: (number) | null;
            readonly TimeInLightSleep?: (number) | null;
            readonly TimeInRemSleep?: (number) | null;
            readonly TotalTimeAwake?: (number) | null;
            readonly UrineColor?: (string) | null;
            readonly WaterConsumption?: (number) | null;
            readonly WaterPercent?: (number) | null;
            readonly WeightInKilograms?: (number) | null;
            readonly YesterdaysTraining?: (string) | null;
        }[] & import("../../cloud/types.js").Json>;
        nutrition: (p: Omit<import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['nutrition'], 'athleteId'>) => Promise<{
            readonly [x: string]: unknown;
            readonly NutritionId?: (number | `${bigint}`) | null;
            readonly AthleteId?: (number | `${bigint}`) | null;
            readonly NutritionDate?: (string) | null;
            readonly Calories?: (number) | null;
            readonly Carbohydrates?: (number) | null;
            readonly Fat?: (number) | null;
            readonly Protein?: (number) | null;
        } & import("../../cloud/types.js").Json>;
        availability: (p: Omit<import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['availability'], 'athleteId'>) => Promise<{
            readonly [x: string]: unknown;
            readonly LimitedAvailability?: (boolean) | null;
            readonly Id?: (number | `${bigint}`) | null;
            readonly PersonId?: (number | `${bigint}`) | null;
            readonly StartDate?: (string) | null;
            readonly EndDate?: (string) | null;
            readonly Type?: (number) | null;
            readonly Description?: (string) | null;
            readonly Reason?: (string) | null;
            readonly AvailableSportTypes?: (readonly (unknown)[]) | null;
        } & import("../../cloud/types.js").Json>;
        strength: (p: Omit<import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['strength'], 'athleteId'>) => Promise<readonly {
            readonly [x: string]: unknown;
            readonly Id?: ((string | number | `${bigint}`)) | null;
            readonly PrescribedDate?: (string) | null;
            readonly PrescribedStartTime?: (string) | null;
            readonly StartDateTime?: (string) | null;
            readonly CompletedDateTime?: (string) | null;
            readonly CalendarId?: ((number | number | `${bigint}`)) | null;
            readonly Title?: (string) | null;
            readonly Instructions?: (string) | null;
            readonly PrescribedDurationInSeconds?: (unknown) | null;
            readonly ExecutedDurationInSeconds?: (number) | null;
            readonly LastUpdatedAt?: (string) | null;
            readonly Rpe?: (number | `${bigint}`) | null;
            readonly Feel?: (number | `${bigint}`) | null;
            readonly Blocks?: (readonly ({
                readonly [field: string]: unknown;
                readonly "Title"?: (string) | null;
                readonly "BlockType"?: (string) | null;
                readonly "Prescriptions"?: (readonly ({
                    readonly [field: string]: unknown;
                    readonly "exercise"?: ({
                        readonly [field: string]: unknown;
                        readonly "title"?: (string) | null;
                        readonly "videoUrl"?: (string) | null;
                        readonly "instructions"?: (string) | null;
                    }) | null;
                    readonly "sets"?: (readonly ({
                        readonly [field: string]: unknown;
                        readonly "parameterValues"?: (readonly ({
                            readonly [field: string]: unknown;
                            readonly "parameter"?: (string) | null;
                            readonly "prescribedValue"?: (string) | null;
                            readonly "executedValue"?: (string) | null;
                        })[]) | null;
                        readonly "isComplete"?: (boolean) | null;
                    })[]) | null;
                    readonly "compliancePercent"?: (number) | null;
                })[]) | null;
                readonly "isComplete"?: (boolean) | null;
                readonly "compliancePercent"?: (number) | null;
            })[]) | null;
            readonly IsComplete?: (boolean) | null;
            readonly CompliancePercent?: (number) | null;
            readonly BlockType?: (string) | null;
            readonly VideoUrl?: (string) | null;
            readonly Parameter?: (string) | null;
            readonly PrescribedValue?: (string) | null;
            readonly ExecutedValue?: (string) | null;
        }[] & import("../../cloud/types.js").Json>;
        planned: (p: Omit<import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['planned'], 'athleteId'>) => Promise<{
            readonly [x: string]: unknown;
            readonly AthleteId?: (string) | null;
            readonly Title?: (string) | null;
            readonly WorkoutDay?: (string) | null;
            readonly TotalTimePlanned?: (string) | null;
            readonly WorkoutType?: (string) | null;
            readonly Structure?: (string) | null;
        } & import("../../cloud/types.js").Json>;
        routes: () => Promise<readonly {
            readonly [x: string]: unknown;
            readonly Id?: ((number | number | `${bigint}`)) | null;
            readonly FileHash?: (string) | null;
            readonly IsDefault?: (boolean) | null;
            readonly WarningMessage?: (string) | null;
            readonly OwnerPersonId?: ((number | number | `${bigint}`)) | null;
            readonly Name?: (string) | null;
            readonly FileName?: (string) | null;
            readonly Description?: (string) | null;
            readonly ApplyCorrections?: (boolean) | null;
        }[] & import("../../cloud/types.js").Json>;
        subscriptions: () => Promise<readonly {
            readonly [x: string]: unknown;
            readonly AthleteId?: (number | `${bigint}`) | null;
        }[] & import("../../cloud/types.js").Json>;
        wod: (p: import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['wod']) => Promise<readonly {
            readonly [x: string]: unknown;
            readonly DistancePlanned?: (number) | null;
            readonly Id?: (number | `${bigint}`) | null;
            readonly IFPlanned?: (unknown) | null;
            readonly StartTimePlanned?: (string) | null;
            readonly TotalTimePlanned?: (number) | null;
            readonly TssPlanned?: (number) | null;
            readonly WorkoutFileFormats?: (readonly (string)[]) | null;
            readonly WorkoutType?: (string) | null;
        }[] & import("../../cloud/types.js").Json>;
        structure: (workoutId: string | number) => Promise<{
            readonly [x: string]: unknown;
            readonly Structure?: (readonly ({
                readonly [field: string]: unknown;
                readonly "IntensityClass"?: (string) | null;
                readonly "Name"?: (string) | null;
                readonly "Length"?: ({
                    readonly [field: string]: unknown;
                    readonly "Unit"?: (string) | null;
                    readonly "Value"?: (number) | null;
                }) | null;
                readonly "Type"?: (string) | null;
                readonly "IntensityTarget"?: ({
                    readonly [field: string]: unknown;
                    readonly "Unit"?: (string) | null;
                    readonly "Value"?: (number) | null;
                    readonly "MinValue"?: (number) | null;
                    readonly "MaxValue"?: (number) | null;
                }) | null;
                readonly "Steps"?: (readonly ({
                    readonly [field: string]: unknown;
                    readonly "IntensityClass"?: (string) | null;
                    readonly "Name"?: (string) | null;
                    readonly "Length"?: ({
                        readonly [field: string]: unknown;
                        readonly "Unit"?: (string) | null;
                        readonly "Value"?: (number) | null;
                    }) | null;
                    readonly "Type"?: (string) | null;
                    readonly "IntensityTarget"?: ({
                        readonly [field: string]: unknown;
                        readonly "Unit"?: (string) | null;
                        readonly "Value"?: (number) | null;
                    }) | null;
                    readonly "CadenceTarget"?: ({
                        readonly [field: string]: unknown;
                        readonly "Unit"?: (string) | null;
                        readonly "MinValue"?: (number) | null;
                        readonly "MaxValue"?: (number) | null;
                    }) | null;
                })[]) | null;
                readonly "OpenDuration"?: (boolean) | null;
            })[]) | null;
        } & import("../../cloud/types.js").Json>;
        events: (date: string) => Promise<readonly {
            readonly [x: string]: unknown;
            readonly Id?: (number | `${bigint}`) | null;
            readonly AthleteId?: (number | `${bigint}`) | null;
            readonly EventDate?: (string) | null;
            readonly EventType?: (string) | null;
            readonly Name?: (string) | null;
            readonly Description?: (string) | null;
            readonly GoalType?: (string) | null;
            readonly Unit?: (string) | null;
        }[] & import("../../cloud/types.js").Json>;
        nextEvent: () => Promise<({
            readonly [x: string]: unknown;
            readonly Id?: (number | `${bigint}`) | null;
            readonly AthleteId?: (number | `${bigint}`) | null;
            readonly EventDate?: (string) | null;
            readonly EventType?: (string) | null;
            readonly Name?: (string) | null;
            readonly Description?: (string) | null;
            readonly GoalType?: (string) | null;
            readonly Unit?: (string) | null;
        } & (string | number | boolean | import("../../cloud/types.js").Json[] | {
            [key: string]: import("../../cloud/types.js").Json;
        })) | null>;
    }>;
    setup: () => {
        readonly status: 'ready';
        readonly session: Readonly<{
            read: <K extends import("./cloud/trainingpeaks-routes.js").TrainingPeaksOperation>(operation: K, input: import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters[K]) => Promise<import("../../cloud/types.js").CloudSanitized<import("./cloud/expected-trainingpeaks.js").TrainingPeaksWireResponses[K], 'webhookurl' | 'access_token' | 'refresh_token' | 'client_secret' | 'authorization' | 'password' | 'token'> & import("../../cloud/types.js").Json>;
            identity: () => Promise<{
                [k: string]: import("../../cloud/types.js").Json;
            }>;
            profile: () => Promise<{
                [k: string]: import("../../cloud/types.js").Json;
            }>;
            zones: (zoneType?: 'heartrate' | 'speed' | 'power') => Promise<{
                readonly [x: string]: unknown;
                readonly SpeedZones?: ({
                    readonly [field: string]: unknown;
                    readonly "Default"?: ({
                        readonly [field: string]: unknown;
                        readonly "Zones"?: (readonly ({
                            readonly [field: string]: unknown;
                            readonly "Label"?: (string) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                        })[]) | null;
                        readonly "Threshold"?: (number) | null;
                        readonly "WorkoutType"?: (string) | null;
                    }) | null;
                    readonly "Swim"?: ({
                        readonly [field: string]: unknown;
                        readonly "Zones"?: (readonly ({
                            readonly [field: string]: unknown;
                            readonly "Label"?: (string) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                        })[]) | null;
                        readonly "Threshold"?: (number) | null;
                        readonly "WorkoutType"?: (string) | null;
                    }) | null;
                    readonly "Run"?: ({
                        readonly [field: string]: unknown;
                        readonly "Zones"?: (readonly ({
                            readonly [field: string]: unknown;
                            readonly "Label"?: (string) | null;
                            readonly "Maximum"?: (number) | null;
                            readonly "Minimum"?: (number) | null;
                        })[]) | null;
                        readonly "Threshold"?: (number) | null;
                        readonly "WorkoutType"?: (string) | null;
                    }) | null;
                }) | null;
            } & import("../../cloud/types.js").Json>;
            workouts: Readonly<{
                list: (p: import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['workouts']) => Promise<readonly {
                    readonly [x: string]: unknown;
                    readonly AthleteId?: ((number | number | `${bigint}`)) | null;
                    readonly CadenceAverage?: ((number | number | `${bigint}`)) | null;
                    readonly CadenceMaximum?: ((number | number | `${bigint}`)) | null;
                    readonly Calories?: ((number | number | `${bigint}`)) | null;
                    readonly Completed?: (boolean) | null;
                    readonly Distance?: (number) | null;
                    readonly ElevationAverage?: (number) | null;
                    readonly ElevationGain?: (number) | null;
                    readonly ElevationLoss?: (number) | null;
                    readonly ElevationMaximum?: (number) | null;
                    readonly ElevationMinimum?: (number) | null;
                    readonly Energy?: (number) | null;
                    readonly HeartRateAverage?: ((number | number | `${bigint}`)) | null;
                    readonly HeartRateMaximum?: ((number | number | `${bigint}`)) | null;
                    readonly HeartRateMinimum?: ((number | number | `${bigint}`)) | null;
                    readonly IF?: (number) | null;
                    readonly Id?: (number | `${bigint}`) | null;
                    readonly NormalizedPower?: (number) | null;
                    readonly PowerAverage?: ((number | number | `${bigint}`)) | null;
                    readonly PowerMaximum?: ((number | number | `${bigint}`)) | null;
                    readonly StartTime?: (string) | null;
                    readonly TempAvg?: (number) | null;
                    readonly TempMax?: (number) | null;
                    readonly TempMin?: (number) | null;
                    readonly TotalTime?: (number) | null;
                    readonly TssActual?: (number) | null;
                    readonly TssCalculationMethod?: (string) | null;
                    readonly VelocityAverage?: (number) | null;
                    readonly VelocityMaximum?: (number) | null;
                    readonly WorkoutDay?: (string) | null;
                    readonly WorkoutType?: (string) | null;
                    readonly Description?: (string) | null;
                    readonly DistancePlanned?: (number) | null;
                    readonly LastModifiedDate?: (string) | null;
                    readonly PreActivityComment?: (string) | null;
                    readonly StartTimePlanned?: (string) | null;
                    readonly Title?: (string) | null;
                    readonly TotalTimePlanned?: (number) | null;
                    readonly WorkoutFileFormats?: (string) | null;
                    readonly Url?: (string) | null;
                    readonly CaloriesPlanned?: (number | `${bigint}`) | null;
                    readonly ElevationGainPlanned?: (number) | null;
                    readonly EnergyPlanned?: (number) | null;
                    readonly Feeling?: (number | `${bigint}`) | null;
                    readonly IFPlanned?: (number) | null;
                    readonly NormalizedSpeed?: (number) | null;
                    readonly Rpe?: (number | `${bigint}`) | null;
                    readonly Tags?: (string) | null;
                    readonly TorqueAverage?: (number) | null;
                    readonly TorqueMaximum?: (number) | null;
                    readonly TssPlanned?: (number) | null;
                    readonly VelocityPlanned?: (number) | null;
                    readonly Hidden?: (boolean) | null;
                    readonly Locked?: (boolean) | null;
                }[] & import("../../cloud/types.js").Json>;
                changed: (p: import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['changedWorkouts']) => Promise<{
                    readonly [x: string]: unknown;
                    readonly Deleted?: (readonly (number)[]) | null;
                    readonly Modified?: (readonly ({
                        readonly [field: string]: unknown;
                        readonly "LastModifiedDate"?: (string) | null;
                        readonly "Id"?: (number | `${bigint}`) | null;
                        readonly "AthleteId"?: (number | `${bigint}`) | null;
                        readonly "WorkoutType"?: (string) | null;
                        readonly "Title"?: (unknown) | null;
                        readonly "WorkoutDay"?: (string) | null;
                    })[]) | null;
                } & import("../../cloud/types.js").Json>;
                get: (workoutId: string | number) => Promise<{
                    readonly [x: string]: unknown;
                    readonly AthleteId?: ((number | number | `${bigint}`)) | null;
                    readonly CadenceAverage?: ((number | number | `${bigint}`)) | null;
                    readonly CadenceMaximum?: ((number | number | `${bigint}`)) | null;
                    readonly Calories?: ((number | number | `${bigint}`)) | null;
                    readonly Completed?: (boolean) | null;
                    readonly Distance?: (number) | null;
                    readonly ElevationAverage?: (number) | null;
                    readonly ElevationGain?: (number) | null;
                    readonly ElevationLoss?: (number) | null;
                    readonly ElevationMaximum?: (number) | null;
                    readonly ElevationMinimum?: (number) | null;
                    readonly Energy?: (number) | null;
                    readonly HeartRateAverage?: ((number | number | `${bigint}`)) | null;
                    readonly HeartRateMaximum?: ((number | number | `${bigint}`)) | null;
                    readonly HeartRateMinimum?: ((number | number | `${bigint}`)) | null;
                    readonly IF?: (number) | null;
                    readonly Id?: (number | `${bigint}`) | null;
                    readonly NormalizedPower?: (number) | null;
                    readonly PowerAverage?: ((number | number | `${bigint}`)) | null;
                    readonly PowerMaximum?: ((number | number | `${bigint}`)) | null;
                    readonly StartTime?: (string) | null;
                    readonly TempAvg?: (number) | null;
                    readonly TempMax?: (number) | null;
                    readonly TempMin?: (number) | null;
                    readonly TotalTime?: (number) | null;
                    readonly TssActual?: (number) | null;
                    readonly TssCalculationMethod?: (string) | null;
                    readonly VelocityAverage?: (number) | null;
                    readonly VelocityMaximum?: (number) | null;
                    readonly WorkoutDay?: (string) | null;
                    readonly WorkoutType?: (string) | null;
                    readonly Description?: (string) | null;
                    readonly DistancePlanned?: (number) | null;
                    readonly LastModifiedDate?: (string) | null;
                    readonly PreActivityComment?: (string) | null;
                    readonly StartTimePlanned?: (string) | null;
                    readonly Title?: (string) | null;
                    readonly TotalTimePlanned?: (number) | null;
                    readonly WorkoutFileFormats?: (string) | null;
                    readonly Url?: (string) | null;
                    readonly CaloriesPlanned?: (number | `${bigint}`) | null;
                    readonly ElevationGainPlanned?: (number) | null;
                    readonly EnergyPlanned?: (number) | null;
                    readonly Feeling?: (number | `${bigint}`) | null;
                    readonly IFPlanned?: (number) | null;
                    readonly NormalizedSpeed?: (number) | null;
                    readonly Rpe?: (number | `${bigint}`) | null;
                    readonly Tags?: (string) | null;
                    readonly TorqueAverage?: (number) | null;
                    readonly TorqueMaximum?: (number) | null;
                    readonly TssPlanned?: (number) | null;
                    readonly VelocityPlanned?: (number) | null;
                    readonly Hidden?: (boolean) | null;
                    readonly Locked?: (boolean) | null;
                } & import("../../cloud/types.js").Json>;
                details: (workoutId: string | number) => Promise<({
                    readonly [x: string]: unknown;
                    readonly WorkoutId?: (number | `${bigint}`) | null;
                    readonly WorkoutChannels?: ({
                        readonly [field: string]: unknown;
                        readonly "Channels"?: (readonly (string)[]) | null;
                        readonly "Data"?: (readonly ({
                            readonly [field: string]: unknown;
                            readonly "Event"?: (string) | null;
                            readonly "MillisecondOffset"?: (number) | null;
                            readonly "Values"?: (readonly (number)[]) | null;
                        })[]) | null;
                    }) | null;
                    readonly SwimStats?: ({
                        readonly [field: string]: unknown;
                        readonly "PoolLength"?: (number) | null;
                        readonly "PoolLengthUnit"?: (string) | null;
                        readonly "Lengths"?: (readonly ({
                            readonly [field: string]: unknown;
                            readonly "Id"?: (number | `${bigint}`) | null;
                            readonly "StartTimeMs"?: (number) | null;
                            readonly "EndTimeMs"?: (number) | null;
                            readonly "StartDistance"?: (number) | null;
                            readonly "TotalElapsedTime"?: (number) | null;
                            readonly "TotalTimerTime"?: (number) | null;
                            readonly "TotalStrokes"?: (number) | null;
                            readonly "SpeedAverage"?: (number) | null;
                            readonly "StrokeCount"?: (unknown) | null;
                            readonly "CadenceAverage"?: (number) | null;
                            readonly "SwimStroke"?: (string) | null;
                            readonly "SwimLengthType"?: (string) | null;
                            readonly "Swolf"?: (number) | null;
                            readonly "HeartRateAverage"?: (number) | null;
                        })[]) | null;
                        readonly "Stats"?: ({
                            readonly [field: string]: unknown;
                            readonly "StartLengthIndex"?: (number) | null;
                            readonly "EndLengthIndex"?: (number) | null;
                            readonly "StartTimeMs"?: (number) | null;
                            readonly "EndTimeMs"?: (number) | null;
                            readonly "ElapsedTimeMs"?: (number) | null;
                            readonly "MovingTimeMs"?: (number) | null;
                            readonly "StoppedTimeMs"?: (number) | null;
                            readonly "SwimStroke"?: (string) | null;
                            readonly "Distance"?: (number) | null;
                            readonly "DistanceNonDrill"?: (number) | null;
                            readonly "DistanceDrill"?: (number) | null;
                            readonly "PaceMinimum"?: (number) | null;
                            readonly "PaceMaximum"?: (number) | null;
                            readonly "PaceAverage"?: (number) | null;
                            readonly "TotalStrokes"?: (number) | null;
                            readonly "StrokeRateMinimum"?: (number) | null;
                            readonly "StrokeRateMaximum"?: (number) | null;
                            readonly "StrokeRateAverage"?: (number) | null;
                            readonly "StrokesPerLengthMinimum"?: (number) | null;
                            readonly "StrokesPerLengthMaximum"?: (number) | null;
                            readonly "StrokesPerLengthAverage"?: (number) | null;
                            readonly "SwolfAverage"?: (number) | null;
                            readonly "DistancePerStroke"?: (number) | null;
                            readonly "HeartRateMinimum"?: (number) | null;
                            readonly "HeartRateMaximum"?: (number) | null;
                            readonly "HeartRateAverage"?: (number) | null;
                        }) | null;
                    }) | null;
                    readonly WorkoutStats?: ({
                        readonly [field: string]: unknown;
                        readonly "Name"?: (string) | null;
                        readonly "StartTimeMs"?: (number) | null;
                        readonly "EndTimeMs"?: (number) | null;
                        readonly "ElapsedTimeMs"?: (number) | null;
                        readonly "StoppedTimeMs"?: (number) | null;
                        readonly "Tss"?: (number) | null;
                        readonly "TssCalculationMethod"?: (string) | null;
                        readonly "IF"?: (number) | null;
                        readonly "HeartRateMinimum"?: (number) | null;
                        readonly "HeartRateMaximum"?: (number) | null;
                        readonly "HeartRateAverage"?: (number) | null;
                        readonly "SpeedAverage"?: (number) | null;
                        readonly "SpeedMaximum"?: (number) | null;
                        readonly "SpeedMinimum"?: (number) | null;
                        readonly "NormalizedSpeed"?: (unknown) | null;
                        readonly "NormalizedPower"?: (number) | null;
                        readonly "PowerAverage"?: (number) | null;
                        readonly "PowerMaximum"?: (number) | null;
                        readonly "PowerMinimum"?: (number) | null;
                        readonly "TorqueAverage"?: (unknown) | null;
                        readonly "TorqueMaximum"?: (unknown) | null;
                        readonly "TorqueMinimum"?: (unknown) | null;
                        readonly "TempMin"?: (number) | null;
                        readonly "TempAvg"?: (number) | null;
                        readonly "TempMax"?: (number) | null;
                        readonly "CadenceAverage"?: (number) | null;
                        readonly "CadenceMaximum"?: (number) | null;
                        readonly "CadenceMinimum"?: (number) | null;
                        readonly "Energy"?: (number) | null;
                        readonly "ElevationGain"?: (number) | null;
                        readonly "ElevationLoss"?: (number) | null;
                        readonly "ElevationMinimum"?: (number) | null;
                        readonly "ElevationAverage"?: (number) | null;
                        readonly "ElevationMaximum"?: (number) | null;
                        readonly "Grade"?: (number) | null;
                        readonly "EfficiencyFactor"?: (number) | null;
                        readonly "EnergyRight"?: (unknown) | null;
                        readonly "PowerPulseDecoupling"?: (number) | null;
                        readonly "SpeedPulseDecoupling"?: (number) | null;
                        readonly "PowerBalanceRight"?: (unknown) | null;
                        readonly "PowerBalanceLeft"?: (unknown) | null;
                        readonly "VAM"?: (number) | null;
                        readonly "VAMWattsPerKg"?: (number) | null;
                        readonly "WattsPerKg"?: (number) | null;
                        readonly "VI"?: (number) | null;
                    }) | null;
                    readonly LapStats?: (readonly ({
                        readonly [field: string]: unknown;
                        readonly "Name"?: (string) | null;
                        readonly "StartTimeMs"?: (number) | null;
                        readonly "EndTimeMs"?: (number) | null;
                        readonly "ElapsedTimeMs"?: (number) | null;
                        readonly "StoppedTimeMs"?: (number) | null;
                        readonly "Tss"?: (number) | null;
                        readonly "TssCalculationMethod"?: (string) | null;
                        readonly "IF"?: (number) | null;
                        readonly "HeartRateMinimum"?: (number) | null;
                        readonly "HeartRateMaximum"?: (number) | null;
                        readonly "HeartRateAverage"?: (number) | null;
                        readonly "SpeedAverage"?: (number) | null;
                        readonly "SpeedMaximum"?: (number) | null;
                        readonly "SpeedMinimum"?: (number) | null;
                        readonly "NormalizedSpeed"?: (unknown) | null;
                        readonly "NormalizedPower"?: (number) | null;
                        readonly "PowerAverage"?: (number) | null;
                        readonly "PowerMaximum"?: (number) | null;
                        readonly "PowerMinimum"?: (number) | null;
                        readonly "TorqueAverage"?: (unknown) | null;
                        readonly "TorqueMaximum"?: (unknown) | null;
                        readonly "TorqueMinimum"?: (unknown) | null;
                        readonly "TempMin"?: (number) | null;
                        readonly "TempAvg"?: (number) | null;
                        readonly "TempMax"?: (number) | null;
                        readonly "CadenceAverage"?: (number) | null;
                        readonly "CadenceMaximum"?: (number) | null;
                        readonly "CadenceMinimum"?: (number) | null;
                        readonly "Energy"?: (number) | null;
                        readonly "ElevationGain"?: (number) | null;
                        readonly "ElevationLoss"?: (number) | null;
                        readonly "ElevationMinimum"?: (number) | null;
                        readonly "ElevationAverage"?: (number) | null;
                        readonly "ElevationMaximum"?: (number) | null;
                        readonly "Grade"?: (number) | null;
                        readonly "EfficiencyFactor"?: (number) | null;
                        readonly "EnergyRight"?: (unknown) | null;
                        readonly "PowerPulseDecoupling"?: (number) | null;
                        readonly "SpeedPulseDecoupling"?: (number) | null;
                        readonly "PowerBalanceRight"?: (unknown) | null;
                        readonly "PowerBalanceLeft"?: (unknown) | null;
                        readonly "VAM"?: (number) | null;
                        readonly "VAMWattsPerKg"?: (number) | null;
                        readonly "WattsPerKg"?: (number) | null;
                        readonly "VI"?: (number) | null;
                    })[]) | null;
                } & (string | number | boolean | import("../../cloud/types.js").Json[] | {
                    [key: string]: import("../../cloud/types.js").Json;
                })) | null>;
                meanMaxes: (workoutId: string | number) => Promise<({
                    readonly [x: string]: unknown;
                    readonly WorkoutId?: (number | `${bigint}`) | null;
                    readonly MeanMaxHeartRates?: ({
                        readonly [field: string]: unknown;
                        readonly "MeanMaxes"?: ({
                            readonly [field: string]: unknown;
                            readonly "5Seconds"?: (number) | null;
                            readonly "10Seconds"?: (number) | null;
                            readonly "12Seconds"?: (number) | null;
                            readonly "20Seconds"?: (number) | null;
                            readonly "30Seconds"?: (number) | null;
                            readonly "1Minute"?: (number) | null;
                            readonly "2Minutes"?: (number) | null;
                            readonly "5Minutes"?: (number) | null;
                            readonly "6Minutes"?: (number) | null;
                            readonly "10Minutes"?: (number) | null;
                            readonly "12Minutes"?: (number) | null;
                            readonly "20Minutes"?: (number) | null;
                            readonly "30Minutes"?: (number) | null;
                            readonly "1Hour"?: (unknown) | null;
                            readonly "90Minutes"?: (unknown) | null;
                            readonly "3Hours"?: (unknown) | null;
                        }) | null;
                    }) | null;
                    readonly MeanMaxPowers?: ({
                        readonly [field: string]: unknown;
                        readonly "MeanMaxes"?: ({
                            readonly [field: string]: unknown;
                            readonly "5Seconds"?: (number) | null;
                            readonly "10Seconds"?: (number) | null;
                            readonly "12Seconds"?: (number) | null;
                            readonly "20Seconds"?: (number) | null;
                            readonly "30Seconds"?: (number) | null;
                            readonly "1Minute"?: (number) | null;
                            readonly "2Minutes"?: (number) | null;
                            readonly "5Minutes"?: (number) | null;
                            readonly "6Minutes"?: (number) | null;
                            readonly "10Minutes"?: (number) | null;
                            readonly "12Minutes"?: (number) | null;
                            readonly "20Minutes"?: (number) | null;
                            readonly "30Minutes"?: (number) | null;
                            readonly "1Hour"?: (number) | null;
                            readonly "90Minutes"?: (number) | null;
                            readonly "3Hours"?: (unknown) | null;
                        }) | null;
                    }) | null;
                    readonly MeanMaxCadences?: ({
                        readonly [field: string]: unknown;
                        readonly "MeanMaxes"?: ({
                            readonly [field: string]: unknown;
                            readonly "5Seconds"?: (number) | null;
                            readonly "10Seconds"?: (number) | null;
                            readonly "12Seconds"?: (number) | null;
                            readonly "20Seconds"?: (number) | null;
                            readonly "30Seconds"?: (number) | null;
                            readonly "1Minute"?: (number) | null;
                            readonly "2Minutes"?: (number) | null;
                            readonly "5Minutes"?: (number) | null;
                            readonly "6Minutes"?: (number) | null;
                            readonly "10Minutes"?: (number) | null;
                            readonly "12Minutes"?: (number) | null;
                            readonly "20Minutes"?: (number) | null;
                            readonly "30Minutes"?: (number) | null;
                            readonly "1Hour"?: (unknown) | null;
                            readonly "90Minutes"?: (unknown) | null;
                            readonly "3Hours"?: (unknown) | null;
                        }) | null;
                    }) | null;
                    readonly MeanMaxSpeeds?: ({
                        readonly [field: string]: unknown;
                        readonly "MeanMaxes"?: ({
                            readonly [field: string]: unknown;
                            readonly "5Seconds"?: (number) | null;
                            readonly "10Seconds"?: (number) | null;
                            readonly "12Seconds"?: (number) | null;
                            readonly "20Seconds"?: (number) | null;
                            readonly "30Seconds"?: (number) | null;
                            readonly "1Minute"?: (number) | null;
                            readonly "2Minutes"?: (number) | null;
                            readonly "5Minutes"?: (number) | null;
                            readonly "6Minutes"?: (number) | null;
                            readonly "10Minutes"?: (number) | null;
                            readonly "12Minutes"?: (number) | null;
                            readonly "20Minutes"?: (number) | null;
                            readonly "30Minutes"?: (number) | null;
                            readonly "1Hour"?: (unknown) | null;
                            readonly "90Minutes"?: (unknown) | null;
                            readonly "3Hours"?: (unknown) | null;
                        }) | null;
                    }) | null;
                    readonly MeanMaxSpeedsByDistance?: ({
                        readonly [field: string]: unknown;
                        readonly "MeanMaxes"?: ({
                            readonly [field: string]: unknown;
                            readonly "400Meter"?: (number) | null;
                            readonly "800Meter"?: (number) | null;
                            readonly "1Kilometer"?: (number) | null;
                            readonly "1600Meter"?: (number) | null;
                            readonly "1Mile"?: (number) | null;
                            readonly "5Kilometer"?: (number) | null;
                            readonly "5Mile"?: (number) | null;
                            readonly "10Kilometer"?: (unknown) | null;
                            readonly "15Kilometer"?: (unknown) | null;
                            readonly "10Mile"?: (unknown) | null;
                            readonly "HalfMarathon"?: (unknown) | null;
                            readonly "30Kilometer"?: (unknown) | null;
                            readonly "Marathon"?: (unknown) | null;
                            readonly "50Kilometer"?: (unknown) | null;
                            readonly "100Kilometer"?: (unknown) | null;
                            readonly "100Mile"?: (unknown) | null;
                        }) | null;
                    }) | null;
                } & (string | number | boolean | import("../../cloud/types.js").Json[] | {
                    [key: string]: import("../../cloud/types.js").Json;
                })) | null>;
                timeInZones: (workoutId: string | number) => Promise<({
                    readonly [x: string]: unknown;
                    readonly WorkoutId?: (number | `${bigint}`) | null;
                    readonly TimeInHeartRateZones?: ({
                        readonly [field: string]: unknown;
                        readonly "TimeInZones"?: ({
                            readonly [field: string]: unknown;
                            readonly "0"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "1"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "2"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "3"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "4"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                        }) | null;
                        readonly "Maximum"?: (number) | null;
                        readonly "Threshold"?: (number) | null;
                        readonly "Resting"?: (number) | null;
                    }) | null;
                    readonly TimeInPowerZones?: ({
                        readonly [field: string]: unknown;
                        readonly "TimeInZones"?: ({
                            readonly [field: string]: unknown;
                            readonly "0"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "1"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "2"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "3"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "4"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "5"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                        }) | null;
                        readonly "Maximum"?: (number) | null;
                        readonly "Threshold"?: (number) | null;
                        readonly "Resting"?: (number) | null;
                    }) | null;
                    readonly TimeInSpeedZones?: ({
                        readonly [field: string]: unknown;
                        readonly "TimeInZones"?: ({
                            readonly [field: string]: unknown;
                            readonly "0"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "1"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "2"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "3"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "4"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "5"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                            readonly "6"?: ({
                                readonly [field: string]: unknown;
                                readonly "Seconds"?: (number) | null;
                                readonly "Minimum"?: (number) | null;
                                readonly "Maximum"?: (number) | null;
                                readonly "Label"?: (string) | null;
                            }) | null;
                        }) | null;
                        readonly "Maximum"?: (number) | null;
                        readonly "Threshold"?: (number) | null;
                        readonly "Resting"?: (number) | null;
                    }) | null;
                } & (string | number | boolean | import("../../cloud/types.js").Json[] | {
                    [key: string]: import("../../cloud/types.js").Json;
                })) | null>;
            }>;
            metrics: (p: import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['metrics']) => Promise<readonly {
                readonly [x: string]: unknown;
                readonly MetricId?: (string) | null;
                readonly AthleteId?: (number | `${bigint}`) | null;
                readonly DateTime?: (string) | null;
                readonly UploadClient?: (string) | null;
                readonly Appetite?: (string) | null;
                readonly BloodGlucose?: (number | `${bigint}`) | null;
                readonly BMI?: (number) | null;
                readonly BMR?: (number) | null;
                readonly Diastolic?: (number | `${bigint}`) | null;
                readonly Fatigue?: (string) | null;
                readonly HRV?: (number) | null;
                readonly HydrationLevel?: (string) | null;
                readonly Injury?: (string) | null;
                readonly InsulinUnits?: (number) | null;
                readonly InsulinType?: (string) | null;
                readonly Menstruation?: (string) | null;
                readonly Mood?: (string) | null;
                readonly Motivation?: (string) | null;
                readonly MuscleMass?: (number) | null;
                readonly Notes?: (string) | null;
                readonly NumberTimesWoken?: (number | `${bigint}`) | null;
                readonly OverallFeeling?: (string) | null;
                readonly PercentFat?: (number) | null;
                readonly Pulse?: (number | `${bigint}`) | null;
                readonly RestwiseScore?: (string) | null;
                readonly RMR?: (number) | null;
                readonly Sickness?: (string) | null;
                readonly SkinFold?: (number) | null;
                readonly SleepElevationInMeters?: (number) | null;
                readonly SleepHours?: (number) | null;
                readonly SleepQuality?: (string) | null;
                readonly Soreness?: (string) | null;
                readonly SPO2?: (number) | null;
                readonly Steps?: (number | `${bigint}`) | null;
                readonly Stress?: (string) | null;
                readonly Systolic?: (number | `${bigint}`) | null;
                readonly TimeInDeepSleep?: (number) | null;
                readonly TimeInLightSleep?: (number) | null;
                readonly TimeInRemSleep?: (number) | null;
                readonly TotalTimeAwake?: (number) | null;
                readonly UrineColor?: (string) | null;
                readonly WaterConsumption?: (number) | null;
                readonly WaterPercent?: (number) | null;
                readonly WeightInKilograms?: (number) | null;
                readonly YesterdaysTraining?: (string) | null;
            }[] & import("../../cloud/types.js").Json>;
            nutrition: (p: Omit<import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['nutrition'], 'athleteId'>) => Promise<{
                readonly [x: string]: unknown;
                readonly NutritionId?: (number | `${bigint}`) | null;
                readonly AthleteId?: (number | `${bigint}`) | null;
                readonly NutritionDate?: (string) | null;
                readonly Calories?: (number) | null;
                readonly Carbohydrates?: (number) | null;
                readonly Fat?: (number) | null;
                readonly Protein?: (number) | null;
            } & import("../../cloud/types.js").Json>;
            availability: (p: Omit<import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['availability'], 'athleteId'>) => Promise<{
                readonly [x: string]: unknown;
                readonly LimitedAvailability?: (boolean) | null;
                readonly Id?: (number | `${bigint}`) | null;
                readonly PersonId?: (number | `${bigint}`) | null;
                readonly StartDate?: (string) | null;
                readonly EndDate?: (string) | null;
                readonly Type?: (number) | null;
                readonly Description?: (string) | null;
                readonly Reason?: (string) | null;
                readonly AvailableSportTypes?: (readonly (unknown)[]) | null;
            } & import("../../cloud/types.js").Json>;
            strength: (p: Omit<import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['strength'], 'athleteId'>) => Promise<readonly {
                readonly [x: string]: unknown;
                readonly Id?: ((string | number | `${bigint}`)) | null;
                readonly PrescribedDate?: (string) | null;
                readonly PrescribedStartTime?: (string) | null;
                readonly StartDateTime?: (string) | null;
                readonly CompletedDateTime?: (string) | null;
                readonly CalendarId?: ((number | number | `${bigint}`)) | null;
                readonly Title?: (string) | null;
                readonly Instructions?: (string) | null;
                readonly PrescribedDurationInSeconds?: (unknown) | null;
                readonly ExecutedDurationInSeconds?: (number) | null;
                readonly LastUpdatedAt?: (string) | null;
                readonly Rpe?: (number | `${bigint}`) | null;
                readonly Feel?: (number | `${bigint}`) | null;
                readonly Blocks?: (readonly ({
                    readonly [field: string]: unknown;
                    readonly "Title"?: (string) | null;
                    readonly "BlockType"?: (string) | null;
                    readonly "Prescriptions"?: (readonly ({
                        readonly [field: string]: unknown;
                        readonly "exercise"?: ({
                            readonly [field: string]: unknown;
                            readonly "title"?: (string) | null;
                            readonly "videoUrl"?: (string) | null;
                            readonly "instructions"?: (string) | null;
                        }) | null;
                        readonly "sets"?: (readonly ({
                            readonly [field: string]: unknown;
                            readonly "parameterValues"?: (readonly ({
                                readonly [field: string]: unknown;
                                readonly "parameter"?: (string) | null;
                                readonly "prescribedValue"?: (string) | null;
                                readonly "executedValue"?: (string) | null;
                            })[]) | null;
                            readonly "isComplete"?: (boolean) | null;
                        })[]) | null;
                        readonly "compliancePercent"?: (number) | null;
                    })[]) | null;
                    readonly "isComplete"?: (boolean) | null;
                    readonly "compliancePercent"?: (number) | null;
                })[]) | null;
                readonly IsComplete?: (boolean) | null;
                readonly CompliancePercent?: (number) | null;
                readonly BlockType?: (string) | null;
                readonly VideoUrl?: (string) | null;
                readonly Parameter?: (string) | null;
                readonly PrescribedValue?: (string) | null;
                readonly ExecutedValue?: (string) | null;
            }[] & import("../../cloud/types.js").Json>;
            planned: (p: Omit<import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['planned'], 'athleteId'>) => Promise<{
                readonly [x: string]: unknown;
                readonly AthleteId?: (string) | null;
                readonly Title?: (string) | null;
                readonly WorkoutDay?: (string) | null;
                readonly TotalTimePlanned?: (string) | null;
                readonly WorkoutType?: (string) | null;
                readonly Structure?: (string) | null;
            } & import("../../cloud/types.js").Json>;
            routes: () => Promise<readonly {
                readonly [x: string]: unknown;
                readonly Id?: ((number | number | `${bigint}`)) | null;
                readonly FileHash?: (string) | null;
                readonly IsDefault?: (boolean) | null;
                readonly WarningMessage?: (string) | null;
                readonly OwnerPersonId?: ((number | number | `${bigint}`)) | null;
                readonly Name?: (string) | null;
                readonly FileName?: (string) | null;
                readonly Description?: (string) | null;
                readonly ApplyCorrections?: (boolean) | null;
            }[] & import("../../cloud/types.js").Json>;
            subscriptions: () => Promise<readonly {
                readonly [x: string]: unknown;
                readonly AthleteId?: (number | `${bigint}`) | null;
            }[] & import("../../cloud/types.js").Json>;
            wod: (p: import("./cloud/trainingpeaks-routes.js").TrainingPeaksParameters['wod']) => Promise<readonly {
                readonly [x: string]: unknown;
                readonly DistancePlanned?: (number) | null;
                readonly Id?: (number | `${bigint}`) | null;
                readonly IFPlanned?: (unknown) | null;
                readonly StartTimePlanned?: (string) | null;
                readonly TotalTimePlanned?: (number) | null;
                readonly TssPlanned?: (number) | null;
                readonly WorkoutFileFormats?: (readonly (string)[]) | null;
                readonly WorkoutType?: (string) | null;
            }[] & import("../../cloud/types.js").Json>;
            structure: (workoutId: string | number) => Promise<{
                readonly [x: string]: unknown;
                readonly Structure?: (readonly ({
                    readonly [field: string]: unknown;
                    readonly "IntensityClass"?: (string) | null;
                    readonly "Name"?: (string) | null;
                    readonly "Length"?: ({
                        readonly [field: string]: unknown;
                        readonly "Unit"?: (string) | null;
                        readonly "Value"?: (number) | null;
                    }) | null;
                    readonly "Type"?: (string) | null;
                    readonly "IntensityTarget"?: ({
                        readonly [field: string]: unknown;
                        readonly "Unit"?: (string) | null;
                        readonly "Value"?: (number) | null;
                        readonly "MinValue"?: (number) | null;
                        readonly "MaxValue"?: (number) | null;
                    }) | null;
                    readonly "Steps"?: (readonly ({
                        readonly [field: string]: unknown;
                        readonly "IntensityClass"?: (string) | null;
                        readonly "Name"?: (string) | null;
                        readonly "Length"?: ({
                            readonly [field: string]: unknown;
                            readonly "Unit"?: (string) | null;
                            readonly "Value"?: (number) | null;
                        }) | null;
                        readonly "Type"?: (string) | null;
                        readonly "IntensityTarget"?: ({
                            readonly [field: string]: unknown;
                            readonly "Unit"?: (string) | null;
                            readonly "Value"?: (number) | null;
                        }) | null;
                        readonly "CadenceTarget"?: ({
                            readonly [field: string]: unknown;
                            readonly "Unit"?: (string) | null;
                            readonly "MinValue"?: (number) | null;
                            readonly "MaxValue"?: (number) | null;
                        }) | null;
                    })[]) | null;
                    readonly "OpenDuration"?: (boolean) | null;
                })[]) | null;
            } & import("../../cloud/types.js").Json>;
            events: (date: string) => Promise<readonly {
                readonly [x: string]: unknown;
                readonly Id?: (number | `${bigint}`) | null;
                readonly AthleteId?: (number | `${bigint}`) | null;
                readonly EventDate?: (string) | null;
                readonly EventType?: (string) | null;
                readonly Name?: (string) | null;
                readonly Description?: (string) | null;
                readonly GoalType?: (string) | null;
                readonly Unit?: (string) | null;
            }[] & import("../../cloud/types.js").Json>;
            nextEvent: () => Promise<({
                readonly [x: string]: unknown;
                readonly Id?: (number | `${bigint}`) | null;
                readonly AthleteId?: (number | `${bigint}`) | null;
                readonly EventDate?: (string) | null;
                readonly EventType?: (string) | null;
                readonly Name?: (string) | null;
                readonly Description?: (string) | null;
                readonly GoalType?: (string) | null;
                readonly Unit?: (string) | null;
            } & (string | number | boolean | import("../../cloud/types.js").Json[] | {
                [key: string]: import("../../cloud/types.js").Json;
            })) | null>;
        }>;
    };
    getActivity: (query: Parameters<typeof client.workouts.list>[0]) => Promise<import("../../api/types.js").HealthPayload<readonly {
        readonly [x: string]: unknown;
        readonly AthleteId?: ((number | number | `${bigint}`)) | null;
        readonly CadenceAverage?: ((number | number | `${bigint}`)) | null;
        readonly CadenceMaximum?: ((number | number | `${bigint}`)) | null;
        readonly Calories?: ((number | number | `${bigint}`)) | null;
        readonly Completed?: (boolean) | null;
        readonly Distance?: (number) | null;
        readonly ElevationAverage?: (number) | null;
        readonly ElevationGain?: (number) | null;
        readonly ElevationLoss?: (number) | null;
        readonly ElevationMaximum?: (number) | null;
        readonly ElevationMinimum?: (number) | null;
        readonly Energy?: (number) | null;
        readonly HeartRateAverage?: ((number | number | `${bigint}`)) | null;
        readonly HeartRateMaximum?: ((number | number | `${bigint}`)) | null;
        readonly HeartRateMinimum?: ((number | number | `${bigint}`)) | null;
        readonly IF?: (number) | null;
        readonly Id?: (number | `${bigint}`) | null;
        readonly NormalizedPower?: (number) | null;
        readonly PowerAverage?: ((number | number | `${bigint}`)) | null;
        readonly PowerMaximum?: ((number | number | `${bigint}`)) | null;
        readonly StartTime?: (string) | null;
        readonly TempAvg?: (number) | null;
        readonly TempMax?: (number) | null;
        readonly TempMin?: (number) | null;
        readonly TotalTime?: (number) | null;
        readonly TssActual?: (number) | null;
        readonly TssCalculationMethod?: (string) | null;
        readonly VelocityAverage?: (number) | null;
        readonly VelocityMaximum?: (number) | null;
        readonly WorkoutDay?: (string) | null;
        readonly WorkoutType?: (string) | null;
        readonly Description?: (string) | null;
        readonly DistancePlanned?: (number) | null;
        readonly LastModifiedDate?: (string) | null;
        readonly PreActivityComment?: (string) | null;
        readonly StartTimePlanned?: (string) | null;
        readonly Title?: (string) | null;
        readonly TotalTimePlanned?: (number) | null;
        readonly WorkoutFileFormats?: (string) | null;
        readonly Url?: (string) | null;
        readonly CaloriesPlanned?: (number | `${bigint}`) | null;
        readonly ElevationGainPlanned?: (number) | null;
        readonly EnergyPlanned?: (number) | null;
        readonly Feeling?: (number | `${bigint}`) | null;
        readonly IFPlanned?: (number) | null;
        readonly NormalizedSpeed?: (number) | null;
        readonly Rpe?: (number | `${bigint}`) | null;
        readonly Tags?: (string) | null;
        readonly TorqueAverage?: (number) | null;
        readonly TorqueMaximum?: (number) | null;
        readonly TssPlanned?: (number) | null;
        readonly VelocityPlanned?: (number) | null;
        readonly Hidden?: (boolean) | null;
        readonly Locked?: (boolean) | null;
    }[] & import("../../cloud/types.js").Json, readonly {
        readonly [x: string]: unknown;
        readonly AthleteId?: ((number | number | `${bigint}`)) | null;
        readonly CadenceAverage?: ((number | number | `${bigint}`)) | null;
        readonly CadenceMaximum?: ((number | number | `${bigint}`)) | null;
        readonly Calories?: ((number | number | `${bigint}`)) | null;
        readonly Completed?: (boolean) | null;
        readonly Distance?: (number) | null;
        readonly ElevationAverage?: (number) | null;
        readonly ElevationGain?: (number) | null;
        readonly ElevationLoss?: (number) | null;
        readonly ElevationMaximum?: (number) | null;
        readonly ElevationMinimum?: (number) | null;
        readonly Energy?: (number) | null;
        readonly HeartRateAverage?: ((number | number | `${bigint}`)) | null;
        readonly HeartRateMaximum?: ((number | number | `${bigint}`)) | null;
        readonly HeartRateMinimum?: ((number | number | `${bigint}`)) | null;
        readonly IF?: (number) | null;
        readonly Id?: (number | `${bigint}`) | null;
        readonly NormalizedPower?: (number) | null;
        readonly PowerAverage?: ((number | number | `${bigint}`)) | null;
        readonly PowerMaximum?: ((number | number | `${bigint}`)) | null;
        readonly StartTime?: (string) | null;
        readonly TempAvg?: (number) | null;
        readonly TempMax?: (number) | null;
        readonly TempMin?: (number) | null;
        readonly TotalTime?: (number) | null;
        readonly TssActual?: (number) | null;
        readonly TssCalculationMethod?: (string) | null;
        readonly VelocityAverage?: (number) | null;
        readonly VelocityMaximum?: (number) | null;
        readonly WorkoutDay?: (string) | null;
        readonly WorkoutType?: (string) | null;
        readonly Description?: (string) | null;
        readonly DistancePlanned?: (number) | null;
        readonly LastModifiedDate?: (string) | null;
        readonly PreActivityComment?: (string) | null;
        readonly StartTimePlanned?: (string) | null;
        readonly Title?: (string) | null;
        readonly TotalTimePlanned?: (number) | null;
        readonly WorkoutFileFormats?: (string) | null;
        readonly Url?: (string) | null;
        readonly CaloriesPlanned?: (number | `${bigint}`) | null;
        readonly ElevationGainPlanned?: (number) | null;
        readonly EnergyPlanned?: (number) | null;
        readonly Feeling?: (number | `${bigint}`) | null;
        readonly IFPlanned?: (number) | null;
        readonly NormalizedSpeed?: (number) | null;
        readonly Rpe?: (number | `${bigint}`) | null;
        readonly Tags?: (string) | null;
        readonly TorqueAverage?: (number) | null;
        readonly TorqueMaximum?: (number) | null;
        readonly TssPlanned?: (number) | null;
        readonly VelocityPlanned?: (number) | null;
        readonly Hidden?: (boolean) | null;
        readonly Locked?: (boolean) | null;
    }[] & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
    getProfile: () => Promise<import("../../api/types.js").HealthPayload<{
        [k: string]: import("../../cloud/types.js").Json;
    }, {
        [k: string]: import("../../cloud/types.js").Json;
    }, import("../../api/types.js").HealthStandardProjection>>;
    getNutrition: (query: Parameters<typeof client.nutrition>[0]) => Promise<import("../../api/types.js").HealthPayload<{
        readonly [x: string]: unknown;
        readonly NutritionId?: (number | `${bigint}`) | null;
        readonly AthleteId?: (number | `${bigint}`) | null;
        readonly NutritionDate?: (string) | null;
        readonly Calories?: (number) | null;
        readonly Carbohydrates?: (number) | null;
        readonly Fat?: (number) | null;
        readonly Protein?: (number) | null;
    } & import("../../cloud/types.js").Json, {
        readonly [x: string]: unknown;
        readonly NutritionId?: (number | `${bigint}`) | null;
        readonly AthleteId?: (number | `${bigint}`) | null;
        readonly NutritionDate?: (string) | null;
        readonly Calories?: (number) | null;
        readonly Carbohydrates?: (number) | null;
        readonly Fat?: (number) | null;
        readonly Protein?: (number) | null;
    } & import("../../cloud/types.js").Json, import("../../api/types.js").HealthStandardProjection>>;
}>;
