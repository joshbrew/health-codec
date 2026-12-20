import{createIHealthDataClient,createIHealthOAuth,type IHealthDataOptions,type IHealthWeight}from'../dist/cloud/ihealth.js';import{iHealthDevice}from'../dist/api/sources.js';import{createHealthApi}from'../dist/api/index.js';
function hints(options:IHealthDataOptions){const c=createIHealthDataClient(options),d=createHealthApi({i:iHealthDevice(c)}).device('i');async function reads(){const p=await c.measurements('weight');const rows:readonly IHealthWeight[]=p.records;const muscle=rows[0]?.MuscaleValue;void muscle;const r=await d.getSleep();if(r.status==='ok'){const raw=r.raw.SRDataList;const hours=r.data.sleep[0]?.HoursSlept;void[raw,hours];}for await(const page of d.api.pages('sport')){void page.records[0]?.SportName;}
 // @ts-expect-error no fabricated PPG cloud endpoint
 c.measurements('ppg');
 // @ts-expect-error no undocumented callback/JSONP query surface
 c.measurements('weight',{callback:'script'});
 // @ts-expect-error native misspelling is retained;no alternate muscle alias
 const bad:number|undefined=p.records[0]?.MuscleValue;void bad;
 }void reads;const oauth=createIHealthOAuth({clientId:'x',clientSecret:'x',redirectUri:'https://host.example/callback',request:options.request});
 // @ts-expect-error refresh must remain bound to host provider user and original callback
 oauth.refresh({refreshToken:'x'});
}
void hints;
