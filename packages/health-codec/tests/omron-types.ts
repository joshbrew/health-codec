import{createOmronUsDataClient,createOmronUsOAuth,type OmronBloodPressure,type OmronUsDataOptions}from'../dist/cloud/omron.js';
import{omronUsDevice}from'../dist/api/sources.js';import{createHealthApi}from'../dist/api/index.js';
function hints(options:OmronUsDataOptions){const api=createOmronUsDataClient(options),d=createHealthApi({omron:omronUsDevice(api)}).device('omron');
 async function reads(){const r=await api.measurements({type:'bloodpressure'});const records:readonly OmronBloodPressure[]=r.records;const flag:boolean|undefined=records[0]?.possibleAfib;void flag;
  const v=await d.getBloodPressure();if(v.status==='ok'){const raw:0=v.raw.status;const pressure= v.data.bloodPressure[0]?.systolic;void[raw,pressure];}
  for await(const page of d.api.pages({type:'weight'})){const weight=page.records[0]?.weight;void weight;}
  // @ts-expect-error US route does not expose undocumented EU-only oxygen reads
  api.measurements({type:'oxygen'});
  // @ts-expect-error no fabricated sleep endpoint
  d.getSleep();
 }
 void reads;
 createOmronUsOAuth({environment:'sandbox',clientId:'x',clientSecret:'x',redirectUri:'https://host.example/callback',request:options.request});
}
void hints;
