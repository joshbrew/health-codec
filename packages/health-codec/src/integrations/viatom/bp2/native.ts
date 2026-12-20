import{createSource}from"../../../core/index.js";
import{viatomBound}from"../codec.js";
import{ViatomError,viatomGatt,type ViatomFrame}from"../types.js";
import{createViatomRequestSession}from"../request-session.js";
import{createViatomFileTransfer}from"../file-transfer.js";
import{decodeViatomFileList}from"../files.js";
import{bp2DecodePolicy,decodeViatomBp2Info,decodeViatomBp2Status,decodeViatomBp2Live}from"./codec.js";
import type{ViatomBp2NativeOptions,ViatomBp2Info,ViatomBp2Connection,ViatomBp2Close}from"./native-types.js";
export const viatomBp2Gatt=viatomGatt.oxy;
/** Internal definition-time snapshot;shared by native/common factories so later caller mutation cannot retarget a device. */
export function snapshotBp2Native(input:ViatomBp2NativeOptions):ViatomBp2NativeOptions{
  bp2DecodePolicy(input);
  const p=input.expectedInfo;
  if(typeof input.expectedDeviceId!=="string"||!input.expectedDeviceId||input.expectedDeviceId.length>256||[input.device,input.openLink].filter(Boolean).length!==1||
    (input.openLink!==undefined&&typeof input.openLink!=="function")||!p||typeof p.serial!=="string"||!/^[\x20-\x7e]{1,18}$/.test(p.serial)||
    typeof p.branch!=="string"||!/^[\x20-\x7e]{8}$/.test(p.branch)||!Array.isArray(p.firmware)||p.firmware.length!==4||
    [...p.firmware].some(n=>!Number.isInteger(n)||n<0||n>255)||!["echo-request","preserve"].includes(input.responseCounter))throw new ViatomError("input");
  viatomBound(p.deviceType,0,65535);viatomBound(input.responseStatus,0,255);viatomBound(input.timeoutMs??5000,1,300000);viatomBound(input.closeTimeoutMs??2000,1,30000);
  viatomBound(input.maxPayloadBytes??8192,1,65535);viatomBound(input.writePauseMs??0,0,1000);
  return{...input,source:createSource({...input.source,deviceId:input.expectedDeviceId}),expectedInfo:{serial:p.serial,branch:p.branch,firmware:[p.firmware[0],p.firmware[1],p.firmware[2],p.firmware[3]],deviceType:p.deviceType}};
}
/** Selected BP2 read-only demand session on the canonical shared A5 lifecycle;no automatic poll/measurement controls. */
export function createViatomBp2(input:ViatomBp2NativeOptions):ViatomBp2Connection{
  const o=snapshotBp2Native(input);let info:ViatomBp2Info|undefined,infoResponse:ViatomFrame|undefined,readyDone=false,polls=0,statusReads=0,closing:Promise<ViatomBp2Close>|undefined;
  const pin=(frame:ViatomFrame)=>{
    const next=decodeViatomBp2Info(frame.payload),p=o.expectedInfo;
    if(next.serial!==p.serial||new TextDecoder().decode(next.branchBytes)!==p.branch||next.deviceType!==p.deviceType||next.firmware.some((n,i)=>n!==p.firmware[i]))throw new ViatomError("ownership");
    info=next;infoResponse=frame;return structuredClone(next);
  };
  const session=createViatomRequestSession({...o,family:"bp2",initialSequence:0,initialize:async exchange=>{pin(await exchange(0xe1));readyDone=true;}});
  const transfer=createViatomFileTransfer(session,o.source,"bp2",{sizeReplyBytes:4});
  const clock=(frame:ViatomFrame)=>({kind:"utc-ms" as const,timeMs:frame.receivedTimeMs!});
  return Object.freeze<ViatomBp2Connection>({
    ready:session.ready,get closed(){return session.closed;},
    metadata(){if(!readyDone)throw new ViatomError("closed");return{profile:o.profile,deviceId:o.expectedDeviceId,info:structuredClone(info!),infoResponse:structuredClone(infoResponse!),mode:"readonly-demand",responseStatus:o.responseStatus,responseCounter:o.responseCounter,calibration:o.calibration??"native-counts",documentedLiveEcgRateHz:250,automaticPolling:false};},
    getInfo:()=>session.operation(async()=>pin(await session.exchange(0xe1))),
    getConfig:()=>session.operation(()=>session.exchange(0)),
    listFiles:()=>session.operation(async()=>{const raw=await session.exchange(241);if(raw.payload.length&&raw.payload[0]>127)throw new ViatomError("capacity");return{source:o.source,files:decodeViatomFileList("oxy2",raw.payload),raw};}),
    readFile:(name,options)=>transfer.readFile(name,options),
    getStatus:()=>session.operation(async()=>{const frame=await session.exchange(6),data=decodeViatomBp2Status(frame.payload,o);statusReads++;return{kind:"bp2-status",source:o.source,data,frame,clock:clock(frame),clockBasis:"host-receipt"};}),
    read:()=>session.operation(async()=>{const frame=await session.exchange(8),data=decodeViatomBp2Live(frame.payload,o);return{kind:"bp2-live",source:o.source,index:polls++,data,frame,clock:clock(frame),clockBasis:"host-receipt"};}),
    stats:()=>({...session.stats(),polls,statusReads}),
    close:()=>closing??=session.close().then(r=>({...r,nativeAcquisitionStopped:false as const,fileReadClosed:transfer.fileReadClosed()})),
  });
}
