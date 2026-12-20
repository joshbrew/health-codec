import { listGatewayStreams } from '../dist/bridges/gateway-client.js';
import { createBrowserGatewaySession } from '../dist/bridges/browser.js';
const $=id=>document.getElementById(id);let session,chart,starting=false,run=0;
// Ephemeral credentials may arrive via a URL fragment, which is removed immediately and never saved.
const fragment=new URLSearchParams(location.hash.slice(1));
if(fragment.has('url'))$('url').value=fragment.get('url');if(fragment.has('token'))$('token').value=fragment.get('token');history.replaceState(null,'',location.pathname+location.search);
const stats={samples:0,batches:0,invalid:0,gaps:0};
const update=()=>Object.entries(stats).forEach(([key,value])=>$(key).textContent=value.toLocaleString());
const options=()=>({url:$('url').value.trim(),token:$('token').value.trim()});
$('discover').onclick=async()=>{
  $('discover').disabled=true;
  try{const streams=await listGatewayStreams(options());$('stream').replaceChildren(...streams.map(stream=>new Option(stream.name,stream.id)));$('stream').disabled=!streams.length;$('start').disabled=!streams.length;$('status').textContent=streams.length?'Choose a configured stream and start a session.':'No streams configured by the gateway operator.';}
  catch(error){$('status').textContent=error.message;}finally{$('discover').disabled=false;}
};
$('stop').onclick=()=>{run++;session?.close();session=undefined;$('stop').disabled=true;$('start').disabled=false;$('discover').disabled=false;$('status').textContent='Session stopped. The gateway releases its native inlet.';};
$('start').onclick=async()=>{
  if(starting||session)return;starting=true;const generation=++run;
  $('start').disabled=true;$('stop').disabled=false;$('discover').disabled=true;
  Object.keys(stats).forEach(key=>stats[key]=0);update();
  try{
    session=createBrowserGatewaySession({...options(),streamId:$('stream').value,processing:{filters:{channels:{'channel:0':[{type:'butterworth-lowpass',frequencyHz:35,order:4}]}},timing:{'*':{channels:['channel:0','channel:1'],sampleRateHz:250,toleranceMs:.1,originSeconds:0}}}});
    const active=session,ready=await active.ready;if(generation!==run)return;
    const descriptor=ready.descriptors[0];$('status').textContent=`Connected · ${descriptor.name} · ${descriptor.channels.length} channels · 250 Hz · original LSL clock · filter running in browser worker`;
    const view=await import('../dist/examples/signal-chart.js');chart?.destroy();chart=view.createSignalChart($('chart'));
    const values=[],raw=[],times=[];
    while(generation===run && !active.closed){
      const batch=await active.read();if(generation!==run)break;
      if(batch){stats.samples+=batch.timestamps.length;stats.batches++;stats.invalid+=batch.processing?.invalidSamples??0;if(batch.processing?.resetReason && batch.processing.resetReason!=='initial')stats.gaps++;
        values.push(...batch.channels[0].values);raw.push(...batch.channels[1].values);times.push(...batch.timestamps);if(values.length>1000){const extra=values.length-1000;values.splice(0,extra);raw.splice(0,extra);times.splice(0,extra);}update();
        await chart.render(Float32Array.from(raw),Float32Array.from(values),250,Float64Array.from(times,t=>t*1000));
      }
      await new Promise(resolve=>setTimeout(resolve,60));
    }
  }catch(error){if(generation===run){$('status').textContent=error.message;session?.close();session=undefined;$('start').disabled=false;$('stop').disabled=true;$('discover').disabled=false;}}
  finally{starting=false;}
};
addEventListener('pagehide',()=>{run++;session?.close();chart?.destroy();});
