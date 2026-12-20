import{defineHealthDevice,healthReading}from"../../api/index.js";
import{configured}from"../../api/configured.js";
import type{createOmronUsDataClient}from"./cloud/client.js";import type{OmronMeasurementQuery}from"./cloud/types.js";
/** Host-configured authorized US Partner API client;common arrays plus complete native page on raw. No polling/token storage. */
export function omronUsDevice(client:ReturnType<typeof createOmronUsDataClient>){
  return defineHealthDevice({...configured("omron-us",client),
    /** Read one BP page,including native AFib flags/zero values and full raw envelope. Native pagination is on .api.pages(). */
    async getBloodPressure(q:Omit<OmronMeasurementQuery<"bloodpressure">,"type">={}){const p=await client.measurements({...q,type:"bloodpressure"});return healthReading(p.records,p.raw);},
    /** Read daily aggregates with optional hourly buckets. Reconcile replacement uploads by native ID;source time/units remain unchanged. */
    async getActivity(q:Omit<OmronMeasurementQuery<"activity">,"type">={}){const p=await client.measurements({...q,type:"activity"});return healthReading(p.records,p.raw);},
    /** Read native weight/body-composition values,including provider negative sentinels,with the original envelope on raw. */
    async getWeight(q:Omit<OmronMeasurementQuery<"weight">,"type">={}){const p=await client.measurements({...q,type:"weight"});return healthReading(p.records,p.raw);},
  });
}
