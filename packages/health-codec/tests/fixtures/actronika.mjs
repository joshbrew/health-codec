export function records() {
  const device={outputType:2,serialNumber:4294967295,deviceType:-1,deviceVersion:null};
  const effect={priority:5,volume:100,speed:1,repeatCount:0,repeatDelay:-0,playAtTime:0,maxDuration:0,effectBoost:-100,overridePatternBoost:false,height:0,heading:720,tilting:-360,frontBackInversion:false,upDownInversion:false,rightLeftInversion:false,frontBackAddition:false,upDownAddition:false,rightLeftAddition:false};
  const audio={deviceName:'default',audioAPI:'any_API',sampleRate:48000,bufferSize:256,nbStreamChannel:-1,suggestedLatency:-1};
  return {DeviceInfo:device,DeviceInfoList:[device,{...device,outputType:1}],EffectProperties:effect,ExpAudioSettings:audio,CAudioSettings:{...audio},ConnectionCallback:{state:0,error:-17,serialNumber:4294967295},LogCallback:{level:4,scope:null,message:'explicit source log'}};
}
