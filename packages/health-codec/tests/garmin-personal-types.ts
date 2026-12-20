import { createGarminPersonalProvider, createGarminPersonalClient, exchangeGarminPersonalKey, garminPersonalReadScope, type GarminQuery } from 'health-codec/cloud/garmin/personal';
import type { CloudContext, CloudProvider } from 'health-codec/cloud';
export async function consume(ctx: CloudContext) {
  const provider: CloudProvider=createGarminPersonalProvider({historyStartDate:'2026-10-21'});
  const token=await exchangeGarminPersonalKey({apiKey:ctx.credential.accessToken,request:ctx.request,nowMs:ctx.nowMs});
  const client=createGarminPersonalClient({request:ctx.request,accessToken:token.accessToken});
  const query: GarminQuery={startDate:'2026-10-21',endDate:'2026-10-21',excludedActivitySubType:['indoor_cycling']};
  return {provider,scope:garminPersonalReadScope,data:await client.read('activities',{},query)};
}
