/** Runs actual common workflows against injected protocol fixtures, never platform hardware. */
export async function proveHapticsPlatforms(load,fixture,proof,MessageChannel){
 const {hapticsOwnership}=await load('local/haptics-lifecycle'),start=hapticsOwnership().unreleasedLeases,uncertainStart=hapticsOwnership().unconfirmedLeases,results={};
 for(const [name,entry,fn]of[
 ['gamepad','local/gamepad','proveGamepad'],['webxr','local/webxr','proveWebXr'],['web-vibration','local/web-vibration','proveWebVibration'],['capacitor-haptics','local/capacitor-haptics','proveCapacitorHaptics'],['apple-haptics','local/apple-haptics','proveAppleHaptics'],['android-view','local/android-view-feedback','proveAndroidView'],['windows-input','local/windows-input-haptics','proveWindowsInput'],['openxr-pcm','local/openxr-pcm','proveOpenXrPcm']]){
  const before=hapticsOwnership().unreleasedLeases,run=(await proof(name))[fn];
  results[name]=name==='openxr-pcm'?await run(await load(entry),await load('local/meta-haptics'),await load('api'),MessageChannel):await run(()=>load(entry),()=>load('api'),()=>fixture(name),()=>load('local/gamepad'));
  const expected=name==='web-vibration'?1:0; // That proof deliberately receives false from cancellation.
  if(hapticsOwnership().unreleasedLeases!==before+expected)throw Error('Unexpected ownership after '+name);
 }
 if(hapticsOwnership().unconfirmedLeases!==uncertainStart+1)throw Error('Missing explicit uncertainty accounting');
 return{platformWorkflows:8,fixtureOnly:true,commonWorkflows:true,sharedLeaseAccounting:true,deliberateFailedCancelQuarantined:true,unreleasedDelta:hapticsOwnership().unreleasedLeases-start,unconfirmedDelta:hapticsOwnership().unconfirmedLeases-uncertainStart,results,backendInstalled:false,nativeRuntimeExecuted:false,physicalOutput:false};
}
