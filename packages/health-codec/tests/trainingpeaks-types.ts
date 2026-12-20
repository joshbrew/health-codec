import {createTrainingPeaksProvider,createTrainingPeaksDataClient,createTrainingPeaksFileClient,assembleTrainingPeaksWindows,trainingPeaksReads} from 'health-codec/cloud/trainingpeaks';
import {createTrainingPeaksSubscriptionAdmin,createTrainingPeaksUploadLogClient} from 'health-codec/cloud/trainingpeaks-admin';
import type {CloudContext,CloudProvider} from 'health-codec/cloud';
declare const request:CloudContext['request'];
const provider:CloudProvider=createTrainingPeaksProvider({clientId:'host-id',clientSecret:'host-secret',redirectUri:'https://host.invalid/callback',metrics:['profile','workout-details','nutrition','strength']});
const config={request,accessToken:'host-token',environment:'sandbox',accountType:'athlete',authenticatedUserId:'123',athleteId:'123',grantedScopes:['athlete:profile','workouts:read','workouts:wod']} as const;
const api=createTrainingPeaksDataClient(config);void api.workouts.get('9007199254740993');void api.strength({startDate:'2026-10-20',endDate:'2026-10-21'});void api.read('athleteZonesByType',{zoneType:'heartrate'});
void createTrainingPeaksFileClient({...config,requestBytes:async()=>({bytes:new Uint8Array(),contentType:'application/octet-stream'})}).structuredWorkout('123','fit','2026-10-21');
void createTrainingPeaksSubscriptionAdmin({request,accessToken:'host',environment:'sandbox',grantedScopes:['webhook:write-subscriptions'],athleteId:'123',authorize:()=>{}});
void createTrainingPeaksUploadLogClient({request,accessToken:'host',environment:'sandbox',grantedScopes:['file:write'],authorize:()=>{}});
void assembleTrainingPeaksWindows([]);void trainingPeaksReads;void provider;
// @ts-expect-error Unsupported zone names cannot enter typed callers.
void api.read('athleteZonesByType',{zoneType:'eeg'});
// @ts-expect-error Health writes are separate from this read client.
void api.workouts.create({});
// @ts-expect-error No arbitrary authenticated URL helper.
void api.read('https://example.invalid',{});
