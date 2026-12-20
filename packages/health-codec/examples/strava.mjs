// Synthetic, offline direct-app example. Never reads environment credentials or writes health data.
import assert from 'node:assert/strict';
import { createStravaTransport, createStravaAuthorization, createStravaClient } from 'health-codec/cloud/strava';
const now=Date.UTC(2026,9,21),athleteId='9007199254740993',activityId='9007199254740997';let calls=0;
const transport=createStravaTransport({clock:()=>now,fetch:async(url,init)=>{
  calls++;const u=new URL(url);
  if(u.pathname==='/oauth/token')return Response.json({token_type:'Bearer',access_token:'synthetic-access',refresh_token:'synthetic-refresh',expires_in:21600,expires_at:now/1000+21600,scope:'read activity:read',athlete:{id:athleteId}});
  if(u.pathname==='/oauth/revoke'){assert.equal(init.method,'POST');return new Response('');}
  if(u.pathname==='/api/v3/athlete')return Response.json({id:athleteId});
  if(u.pathname===`/api/v3/activities/${activityId}`)return Response.json({id:activityId,athlete:{id:athleteId},unknown_quality:null});
  if(u.pathname.endsWith('/streams'))return Response.json({time:{data:[0,1,4],series_type:'time',original_size:3,resolution:'high'},heartrate:{data:[68,71,72],series_type:'time',original_size:3,resolution:'high'}});
  throw Error('Unexpected synthetic route');
}});
const auth=createStravaAuthorization({request:transport.request,clientId:'12345',clientSecret:'synthetic-client-secret',redirectUri:'https://host.example/strava/callback',clock:()=>now});
try{
  const flow=auth.begin({scopes:['read','activity:read'],expectedAthleteId:athleteId});
  const callback=new URL('https://host.example/strava/callback');callback.search=new URLSearchParams({state:flow.state,code:'synthetic-code',scope:'read,activity:read'}).toString();
  const credential=await auth.complete(callback.href);
  const client=createStravaClient({request:transport.request,credential,clock:()=>now});
  try{
    const streams=await client.activityStreams(activityId,['time','heartrate']);
    assert.deepEqual(streams.time.data,[0,1,4]);assert.equal(streams.heartrate.original_size,3);
    await auth.revoke(credential.refreshToken,'refresh_token');
    console.log(JSON.stringify({synthetic:true,networkRequests:0,simulatedCalls:calls,ownerVerified:true,channels:Object.keys(streams).length,samples:streams.time.data.length,persistentHealthRecords:0}));
  }finally{client.close();}
}finally{auth.close();transport.close();}
