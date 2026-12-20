import {createDexcomProvider,createDexcomDataClient,assembleDexcomWindows,dexcomReads} from 'health-codec/cloud/dexcom';
import {createDexcomTlsTransport} from 'health-codec/cloud/dexcom-node';
import type {CloudContext,CloudProvider} from 'health-codec/cloud';
declare const request:CloudContext['request'];
const provider:CloudProvider=createDexcomProvider({clientId:'host-client',clientSecret:'host-secret',redirectUri:'https://host.invalid/callback',environment:'production',region:'eu',metrics:['egvs','events','devices']});
const api=createDexcomDataClient({request,accessToken:'server-token',providerUserId:'client-scoped-id'});
void api.egvs({startDate:'2026-10-20T00:00:00Z',endDate:'2026-10-21T00:00:00Z'});void api.devices();void api.dataRange({lastSyncTime:'2026-10-21T00:00:00Z'});
const transport=createDexcomTlsTransport();const fetch:typeof globalThis.fetch=transport.fetch;void fetch;void transport.close();void provider;void assembleDexcomWindows([]);void dexcomReads;
// @ts-expect-error Devices has no date-window or arbitrary user selector in the schema.
void api.devices({userId:'someone-else'});
// @ts-expect-error Unknown region must not select an arbitrary host.
void createDexcomDataClient({request,accessToken:'token',region:'arbitrary'});
// @ts-expect-error The acquisition API has no health writes.
void api.updateEvents({});
