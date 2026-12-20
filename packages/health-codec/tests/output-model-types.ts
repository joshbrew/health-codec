import {createHealthApi,defineHealthDevice,healthReady,healthReading} from 'health-codec/api';
import {ouraDevice,whoopDevice,dexcomDevice,nativeHealthDevice,myFitnessPalDevice,googleHealthDevice} from 'health-codec/api/sources';
import {createOuraDataClient} from 'health-codec/cloud/oura';
import {createWhoopDataClient} from 'health-codec/cloud/whoop';
import {createDexcomDataClient} from 'health-codec/cloud/dexcom';
import {createGoogleHealthDataClient} from 'health-codec/cloud/google-health';
import {createIntervalsDataClient} from 'health-codec/cloud/intervals';
import {createRideWithGpsDataClient} from 'health-codec/cloud/ridewithgps';
import {createGarminPersonalClient} from 'health-codec/cloud/garmin/personal';
import {createPolarAccessLinkClient} from 'health-codec/cloud/polar';
import {createStravaClient} from 'health-codec/cloud/strava';
import {createSuuntoDataClient} from 'health-codec/cloud/suunto';
import {createWahooDataClient} from 'health-codec/cloud/wahoo';
import {createConcept2DataClient} from 'health-codec/cloud/concept2';
import {createTrainingPeaksDataClient} from 'health-codec/cloud/trainingpeaks';
import {createNightscoutDataClient} from 'health-codec/cloud/nightscout';
import {createBiostrapDataClient} from 'health-codec/cloud/biostrap';
import type {CloudTypedProvider} from 'health-codec/cloud';
import type {WithingsRecordOutputs} from 'health-codec/cloud/withings';

declare const oura:ReturnType<typeof createOuraDataClient>;
declare const whoop:ReturnType<typeof createWhoopDataClient>;
declare const dexcom:ReturnType<typeof createDexcomDataClient>;
declare const google:ReturnType<typeof createGoogleHealthDataClient>;
const api=createHealthApi({ring:ouraDevice(oura),band:whoopDevice(whoop),glucose:dexcomDevice(dexcom),google:googleHealthDevice(google)});
void api.device('ring').getSleep({start:'2026-10-01'}).then(result=>{if(result.status==='ok'){
  const sleep=result.data.sleep.data[0];const seconds:number|`${bigint}`|null|undefined=sleep.total_sleep_duration;void seconds;
  // @ts-expect-error Known sleep duration has a numeric native shape, not an arbitrary string.
  const invalid:string=sleep.total_sleep_duration;void invalid;
}});
void api.device('band').getSleep({limit:25}).then(result=>{if(result.status==='ok'){
  const sleep=result.data.sleep.records?.[0];const score=sleep?.score;void score;
}});
void api.device('ring').api.get('sleep','document');
// @ts-expect-error WHOOP uses cycle/sleep/workout operations, not Oura document methods.
void api.device('band').api.get('sleep','document');
// @ts-expect-error A concrete source retains its own query parameter names.
void api.device('ring').getSleep({limit:25});
void api.device('google').getHeartRate({}).then(result=>{if(result.status==='ok'){
  const bpm=result.data.heartRate.dataPoints?.[0].heartRate;void bpm;
}});
// @ts-expect-error A setup implementation must return ready/action-required, rather than a bare string.
defineHealthDevice({id:'bad-setup',transport:'serial',setup:async()=> 'connected'});
// @ts-expect-error Registered streams must yield payloads with native data AND raw.
defineHealthDevice({id:'bad-stream',transport:'serial',setup:()=>healthReady({}),streams:{ppg:async function*(){yield {samples:new Int16Array(1)};}}});
// @ts-expect-error Registered metric readers must return native data/raw payloads.
defineHealthDevice({id:'bad-reader',transport:'serial',setup:()=>healthReady({}),getPpg:async()=>new Int16Array(1)});

// Actual public read outputs, rather than a detached model catalog.
declare const intervals:ReturnType<typeof createIntervalsDataClient>;
void intervals.activities.list({oldest:'2026-10-01',newest:'2026-10-21'}).then(rows=>{const name:string|undefined=rows[0].name;void name;});
declare const rides:ReturnType<typeof createRideWithGpsDataClient>;
void rides.routes.get('123').then(row=>{const name:string|undefined=row.route.name;void name;});
declare const garmin:ReturnType<typeof createGarminPersonalClient>;
void garmin.read('heart-rate',{}, {date:'2026-10-21'}).then(row=>{const values=row.heartRateValues;void values;});
declare const polar:ReturnType<typeof createPolarAccessLinkClient>;
void polar.sleepForDate('2026-10-21').then(row=>{const id=row['polar_user'];void id;});
declare const strava:ReturnType<typeof createStravaClient>;
void strava.activity('123').then(row=>{const name:string|undefined=row.name;void name;});
declare const suunto:ReturnType<typeof createSuuntoDataClient>;
void suunto.samples.sleep(0,1000).then(rows=>{const sleep=rows[0].entryData;void sleep;});
declare const wahoo:ReturnType<typeof createWahooDataClient>;
void wahoo.workoutSummary('123').then(row=>{const hr:string|null|undefined=row?.heart_rate_avg;void hr;});
declare const concept2:ReturnType<typeof createConcept2DataClient>;
void concept2.strokes('123').then(row=>{const distance:number|`${bigint}`|null|undefined=row.data?.[0].d;void distance;});
declare const peaks:ReturnType<typeof createTrainingPeaksDataClient>;
void peaks.metrics({startDate:'2026-10-01',endDate:'2026-10-02'}).then(rows=>{const hr:number|`${bigint}`|null|undefined=rows[0].Pulse;void hr;});
declare const nightscout:ReturnType<typeof createNightscoutDataClient>;
void nightscout.search('entries').then(page=>{const glucose=page.result[0].sgv;void glucose;});
declare const biostrap:ReturnType<typeof createBiostrapDataClient>;
void biostrap.sleep.sessions('2026-10-21').then(page=>{const data=page.data;void data;});
declare const withings:CloudTypedProvider<WithingsRecordOutputs>;
type ExpectedWithings=WithingsRecordOutputs['raw-ppg'];
declare const window:ExpectedWithings;const seconds:number=window.requestWindow.startdate;void seconds;void withings;
void nativeHealthDevice;void myFitnessPalDevice;void healthReading;
