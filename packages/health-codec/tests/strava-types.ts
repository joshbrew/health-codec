import { createStravaAuthorization, createStravaClient, createStravaTransport, createStravaSubscriptionClient, stravaReadScopes, stravaStreamKeys, verifyStravaWebhook } from 'health-codec/cloud/strava';
import type { StravaCredential, StravaStreamKey } from 'health-codec/cloud/strava';
import type { CloudContext } from 'health-codec/cloud';
export function consume(request:CloudContext['request'],credential:StravaCredential){
  const client=createStravaClient({request,credential}),keys:readonly StravaStreamKey[]=stravaStreamKeys;
  const auth=createStravaAuthorization({request,clientId:'12345',clientSecret:'synthetic-secret',redirectUri:'https://host.example/callback'});
  return {client,auth,scopes:stravaReadScopes,streams:()=>client.activityStreams('123',keys),transport:()=>createStravaTransport(),subscriptions:()=>createStravaSubscriptionClient({request,clientId:'12345',clientSecret:'synthetic-secret'})};
}
export const verify=verifyStravaWebhook;
