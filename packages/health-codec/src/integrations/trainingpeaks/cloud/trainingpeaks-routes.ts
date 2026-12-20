/** Public partner wiki routes reviewed 2026-10-21. Conflicts and exclusions: evidence/coverage/trainingpeaks-coverage.json. */
const route=(path:string,scope:string,role:'athlete'|'coach'|'both',shape:'object'|'array'|'single'|'changes'|'optional',params:readonly string[]=[])=>Object.freeze({path,scope,role,shape,params:Object.freeze(params)});
export const trainingPeaksReads=Object.freeze({
 version:route('/v1/info/version','','both','object'),
 athleteProfile:route('/v1/athlete/profile','athlete:profile','athlete','object'),
 athleteZones:route('/v1/athlete/profile/zones','athlete:profile','athlete','object'),
 athleteZonesByType:route('/v1/athlete/profile/zones/{zoneType}','athlete:profile','athlete','object',['zoneType']),
 coachProfile:route('/v1/coach/profile','coach:athletes','coach','object'),
 coachAthletes:route('/v1/coach/athletes','coach:athletes','coach','array'),
 coachAthleteZones:route('/v1/coach/athletes/{athleteId}/zones','coach:athletes','coach','object',['athleteId']),
 coachAthleteZonesByType:route('/v1/coach/athletes/{athleteId}/zones/{zoneType}','coach:athletes','coach','object',['athleteId','zoneType']),
 coachAssistants:route('/v1/coach/assistants','coach:athletes','coach','array'),
 coachAssistant:route('/v1/coach/assistants/{assistantId}','coach:athletes','coach','single',['assistantId']),
 coachAssistantAthletes:route('/v1/coach/assistants/{assistantId}/athletes','coach:athletes','coach','array',['assistantId']),
 availability:route('/v1/athletes/{athleteId}/availability','athlete-availability:read','both','single',['athleteId','startDate','endDate','pageSize','page']),
 nutrition:route('/v1/athletes/{athleteId}/nutrition','nutrition:read','both','single',['athleteId','startDate','endDate','pageSize','page']),
 workouts:route('/v2/workouts/{startDate}/{endDate}','workouts:read','athlete','array',['startDate','endDate','includeDescription']),
 athleteWorkouts:route('/v2/workouts/{athleteId}/{startDate}/{endDate}','workouts:read','coach','array',['athleteId','startDate','endDate','includeDescription']),
 changedWorkouts:route('/v2/workouts/changed','workouts:read','athlete','changes',['date','pageSize','page','includeDescription','workoutTypeFilter']),
 athleteChangedWorkouts:route('/v2/workouts/{athleteId}/changed','workouts:read','coach','changes',['athleteId','date','pageSize','page','includeDescription','workoutTypeFilter']),
 workout:route('/v2/workouts/id/{workoutId}','workouts:read','athlete','single',['workoutId','includeDescription']),
 athleteWorkout:route('/v2/workouts/{athleteId}/id/{workoutId}','workouts:read','coach','single',['athleteId','workoutId','includeDescription']),
 meanMaxes:route('/v2/workouts/id/{workoutId}/meanmaxes','workouts:read','athlete','optional',['workoutId']),
 athleteMeanMaxes:route('/v2/workouts/{athleteId}/id/{workoutId}/meanmaxes','workouts:read','coach','optional',['athleteId','workoutId']),
 timeInZones:route('/v2/workouts/id/{workoutId}/timeinzones','workouts:read','athlete','optional',['workoutId']),
 athleteTimeInZones:route('/v2/workouts/{athleteId}/id/{workoutId}/timeinzones','workouts:read','coach','optional',['athleteId','workoutId']),
 details:route('/v2/workouts/id/{workoutId}/details','workouts:details','athlete','optional',['workoutId']),
 athleteDetails:route('/v2/workouts/{athleteId}/id/{workoutId}/details','workouts:details','coach','optional',['athleteId','workoutId']),
 strength:route('/v2/athletes/{athleteId}/strength-workouts','workouts:read','both','array',['athleteId','startDate','endDate','pageSize','page']),
 planned:route('/v1/workouts/plan','workouts:plan','both','single',['athleteId','startDate','endDate','pageSize','page']),
 wod:route('/v2/workouts/wod/{date}','workouts:wod','athlete','array',['date','numberOfDays','includeDescription','workoutTypeFilter']),
 structure:route('/v2/workouts/wod/file/{workoutId}/','workouts:wod','athlete','object',['workoutId','format']),
 metrics:route('/v2/metrics/{startDate}/{endDate}','metrics:read','athlete','array',['startDate','endDate']),
 athleteMetrics:route('/v2/metrics/{athleteId}/{startDate}/{endDate}','metrics:read','coach','array',['athleteId','startDate','endDate']),
 events:route('/v2/events/{date}','events:read','athlete','array',['date']),
 nextEvent:route('/v2/events/next','events:read','athlete','optional'),
 routes:route('/v2/athletes/{athleteId}/routes','routes:read','both','array',['athleteId']),
 subscriptions:route('/v1/webhook/subscriptions','webhook:read-subscriptions','both','array',['AthleteId'])
});
export type TrainingPeaksOperation=keyof typeof trainingPeaksReads;
type Id=string|number;
type Range={readonly startDate:string;readonly endDate:string};
type Paged=Range&{readonly pageSize?:number;readonly page?:number};
type Description={readonly includeDescription?:boolean};
type Changed={readonly date:string;readonly pageSize?:number;readonly page?:number;readonly includeDescription?:boolean;readonly workoutTypeFilter?:string};
type Workout={readonly workoutId:Id};
type Athlete={readonly athleteId:Id};
export interface TrainingPeaksParameters {
 version:Record<string,never>;athleteProfile:Record<string,never>;athleteZones:Record<string,never>;athleteZonesByType:{readonly zoneType:'heartrate'|'speed'|'power'};
 coachProfile:Record<string,never>;coachAthletes:Record<string,never>;coachAthleteZones:Athlete;coachAthleteZonesByType:Athlete&{readonly zoneType:'heartrate'|'speed'|'power'};
 coachAssistants:Record<string,never>;coachAssistant:{readonly assistantId:Id};coachAssistantAthletes:{readonly assistantId:Id};
 availability:Athlete&Paged;nutrition:Athlete&Paged;workouts:Range&Description;athleteWorkouts:Athlete&Range&Description;
 changedWorkouts:Changed;athleteChangedWorkouts:Athlete&Changed;workout:Workout&Description;athleteWorkout:Athlete&Workout&Description;
 meanMaxes:Workout;athleteMeanMaxes:Athlete&Workout;timeInZones:Workout;athleteTimeInZones:Athlete&Workout;details:Workout;athleteDetails:Athlete&Workout;
 strength:Athlete&Paged;planned:Athlete&Paged;wod:{readonly date:string;readonly numberOfDays?:number;readonly includeDescription?:boolean;readonly workoutTypeFilter?:string};
 structure:Workout&{readonly format:'json'};metrics:Range;athleteMetrics:Athlete&Range;events:{readonly date:string};nextEvent:Record<string,never>;
 routes:Athlete;subscriptions:{readonly AthleteId:Id};
}
