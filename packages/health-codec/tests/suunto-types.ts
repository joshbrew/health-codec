import {createSuuntoProvider,createSuuntoDataClient,createSuuntoFileClient,assembleSuuntoSampleWindows,suuntoWorkoutExtensions} from 'health-codec/cloud/suunto';
import {createSuuntoWebhookVerifier} from 'health-codec/cloud/suunto-webhooks';
import type {CloudContext,CloudProvider} from 'health-codec/cloud';
declare const request:CloudContext['request'];
const provider:CloudProvider=createSuuntoProvider({clientId:'host-client',clientSecret:'host-secret',subscriptionKey:'host-key',redirectUri:'https://host.invalid/callback',metrics:['workouts','sleep','guides']});
const api=createSuuntoDataClient({request,accessToken:'host-token',subscriptionKey:'host-key',providerUserId:'host-user'});
void api.workouts.list({since:0,until:1,limit:1});void api.workouts.get('a'.repeat(24),suuntoWorkoutExtensions);void api.samples.sleep(0,1);void api.routes.list();void api.pointsOfInterest.get('key');void api.guides.list();void api.uploadStatus('id');
const files=createSuuntoFileClient({request,accessToken:'host-token',subscriptionKey:'host-key',requestBytes:async()=>({bytes:new Uint8Array(),contentType:'application/octet-stream'})});void files.guideZip('guide-id');
void createSuuntoWebhookVerifier({notificationSecret:'host-notification-secret'});void assembleSuuntoSampleWindows([]);void provider;
// @ts-expect-error No guessed extension selectors.
void api.workouts.get('a'.repeat(24),['UnknownExtension']);
// @ts-expect-error No health/navigation writes.
void api.routes.create({});
// @ts-expect-error No invented profile endpoint.
void api.profile();
