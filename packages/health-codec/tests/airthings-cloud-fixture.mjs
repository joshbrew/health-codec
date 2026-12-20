/** Synthetic public-schema fixtures only. No live account,secret or physical device. */
export const airthingsCloudAccount='00000000-0000-4000-8000-000000000001',airthingsCloudSerial='2930123456';
export function airthingsCloudFixture(){const calls=[];let mode='consumer',next,token=0;const current={results:[{serialNumber:airthingsCloudSerial,recorded:null,batteryPercentage:0,sensors:[{sensorType:'temp',value:0,unit:'degC'},null,{sensorType:'pressure',value:1013,unit:'hPa'}],future:{keep:true}}],hasNext:false,totalPages:1,extension:'preserve'};
  const request=async input=>{calls.push(input);if(next){const r=await next(input);if(r!==undefined)return{data:r,headers:{}};}const url=new URL(input.url);let data;
    if(url.pathname==='/v1/token'){const body=JSON.parse(input.body);data={access_token:'synthetic-access-'+(++token),token_type:'Bearer',expires_in:3600,scope:body.scope??['read:device'],...(body.grant_type==='refresh_token'?{refresh_token:'synthetic-refresh-rotated'}:{})};}
    else if(url.pathname==='/v1/accounts')data={accounts:[{id:airthingsCloudAccount,name:null}]};
    else if(url.hostname==='consumer-api.airthings.com'){if(url.pathname.endsWith('/sensors'))data=current;else if(url.pathname.endsWith('/remote-control'))data={mode:'MANUAL',fanSpeed:1};else data={devices:[{serialNumber:airthingsCloudSerial,name:'Synthetic room',type:'WAVE_PLUS',sensors:['temp','pressure'],home:null}]};}
    else if(url.pathname.endsWith('/latest-samples'))data={data:{time:0,temp:0,pressure:null,co2:0,pm25:null},future:'preserve'};
    else if(url.pathname.endsWith('/samples')||/\/(hourly-radon|mold|virus-risk|occupancy|ventilation)-samples$/.test(url.pathname))data={data:{time:[0,1],temp:[0,null],co2:null,future:[1]},start:url.searchParams.get('start'),end:url.searchParams.get('end'),measurementSystem:'METRIC',cursor:null};
    else if(url.pathname.endsWith('/battery'))data={id:airthingsCloudSerial,data:null};
    else if(url.pathname==='/v1/devices')data={devices:[]};
    else if(url.pathname.startsWith('/v1/devices/'))data={id:airthingsCloudSerial,deviceType:'WAVE_PLUS',productName:'Synthetic Wave Plus',sensors:['temp','pressure'],segment:null,location:null};else data={};return{data,headers:{}};};
  const context=(selected='consumer',extra={})=>({target:{id:'local-airthings',providerId:'airthings-'+selected,ownerId:'owner',targetUserId:'participant',providerUserId:airthingsCloudAccount,environment:'production'},credential:{kind:'oauth2',accessToken:'synthetic-access',scopes:[selected==='consumer'?'read:device:current_values':'read:device'],expiresAtMs:3600000},signal:new AbortController().signal,nowMs:86400000,request,deferRequestsUntil:async()=>{},metric:selected==='consumer'?'current':'history',cursor:null,...extra});
  return{calls,current,request,context,setReply:f=>{next=f;}};
}
