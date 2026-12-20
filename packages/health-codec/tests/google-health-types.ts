import {createGoogleHealthProvider,createGoogleHealthDataClient,createGoogleHealthFileClient,assembleGoogleHealthWindows,googleHealthReadScopes} from 'health-codec/cloud/google-health';
import {createGoogleHealthAdminClient} from 'health-codec/cloud/google-health-admin';
import {createGoogleHealthWebhookVerifier,googleHealthWebhookKeysetUrl} from 'health-codec/cloud/google-health-webhooks';
import type {CloudContext,CloudProvider,Json} from 'health-codec/cloud';
declare const request:CloudContext['request'];
const provider:CloudProvider=createGoogleHealthProvider({clientId:'host-client',clientSecret:'host-secret',redirectUri:'https://host.invalid/callback',scopes:googleHealthReadScopes,dataTypes:['heart-rate','electrocardiogram','sleep']});
const api=createGoogleHealthDataClient({request,accessToken:'host-token',scopes:googleHealthReadScopes,providerUserId:'user-123'});
void api.list('heart-rate',{range:{clock:'physical',start:'2026-10-21T00:00:00Z'}});void api.reconcile('sleep');void api.profile();void api.devices.list();
void api.rollUp('steps',{range:{clock:'physical',start:'2026-10-21T00:00:00Z',end:'2026-10-22T00:00:00Z'}});
void api.dailyRollUp('heart-rate',{range:{clock:'civil',start:'2026-10-21',end:'2026-10-22'}});
const files=createGoogleHealthFileClient({request,accessToken:'host-token',scopes:googleHealthReadScopes,requestBytes:async()=>({bytes:new Uint8Array(),contentType:'application/octet-stream'})});void files.exerciseTcx('users/me/dataTypes/exercise/dataPoints/123');
const windows=assembleGoogleHealthWindows([]);for(const window of windows){const points:Json[]=window.points;void points;}
const admin=createGoogleHealthAdminClient({request,accessToken:'host-admin-token',projectNumber:'123456789'});void admin.subscribers.list();void admin.subscriptions.list('my-sub');
void createGoogleHealthWebhookVerifier({keyset:{key:[]},keysetExpiresAtMs:1,authorizationSecrets:['host-hook-secret'],subscriptionNames:['my-subscription']});void googleHealthWebhookKeysetUrl;void provider;
// @ts-expect-error No arbitrary endpoint names.
void api.list('invented-sensor');
// @ts-expect-error No data/control writes.
void api.create('steps',{});
// @ts-expect-error No raw query strings.
void api.list('steps',{filter:'arbitrary-code'});
