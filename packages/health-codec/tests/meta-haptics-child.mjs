import * as api from '/core/local/meta-haptics.js';
self.onmessage=event=>{
 try {
  const renderer=api.createMetaHapticsRenderer({clip:api.readMetaHaptic(event.data.effect),acf:api.readMetaHapticsAcf(event.data.acf),mode:'pcm',sampleRate:2000});
  const buffer=new Float32Array(256),written=renderer.renderInto(buffer);renderer.close();
  postMessage({buffer:buffer.buffer,written},[buffer.buffer]);postMessage({detached:buffer.byteLength===0});
 } catch(error){postMessage({error:String(error.stack??error)});}
};
