import {createBiostrapDataClient,createBiostrapProvider,assembleBiostrapWindows,biostrapReads,biostrapReadCapability}from 'health-codec/cloud/biostrap';
import {createBiostrapExportClient,createBiostrapSdkTokenClient}from 'health-codec/cloud/biostrap-admin';
import {createBiostrapHttp2Transport}from 'health-codec/cloud/biostrap-node';
import type {CloudContext,CloudProvider}from 'health-codec/cloud';
declare const request:CloudContext['request'];
const provider:CloudProvider=createBiostrapProvider({authentication:{kind:'organization-key'},calendarTimeZone:'America/Los_Angeles',authorizeMember:()=>{},metrics:['biometrics','sleep','devices']});
const api=createBiostrapDataClient({request,authentication:{kind:'organization-key',apiKey:'host-secret',userId:'selected-user'},authorizeMember:()=>{},authorizeOrganization:()=>{}});
void api.biometrics(0);void api.sleep.trend('2026-10-21','week');void api.organization.subscription({lookupID:'by-user-id'});void api.timeseries.biometrics(1,2,'ibi');
void createBiostrapExportClient({request,legacyEvoAccess:true,apiKey:'host',authorize:()=>{}});
void createBiostrapSdkTokenClient({request,authentication:{kind:'sdk-key',key:'host-secret'},organizationId:'org',authorize:()=>{}});
const transport=createBiostrapHttp2Transport();const fetch:typeof globalThis.fetch=transport.fetch;void fetch;void transport.close();
void provider;void assembleBiostrapWindows([]);void biostrapReads;void biostrapReadCapability;
// @ts-expect-error User selection is pinned in the auth contract, not an arbitrary query parameter.
void api.read('getBiometrics',{'last-timestamp':0,limit:50,user_id:'other'});
// @ts-expect-error No health/account/device write methods on the acquisition client.
void api.organization.createUser({});
// @ts-expect-error No arbitrary authenticated URL reader.
void api.read('https://example.invalid',{});
