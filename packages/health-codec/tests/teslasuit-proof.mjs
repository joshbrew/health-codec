export async function runTeslasuitProof({entry='health-codec/local/teslasuit',catalogEntry='health-codec/local/teslasuit/catalog',fixture=new URL('./fixtures/teslasuit.mjs',import.meta.url).href}={}){
 const {decodeTeslasuitRecord,classifyTeslasuitStatus,teslasuitRecordSchema,teslasuitEnums}=await import(entry),{teslasuitNativeFunctions}=await import(catalogEntry),{teslasuitRecords}=await import(fixture);
 const check=v=>{if(!v)throw Error('Teslasuit copied-record proof failed');},records=teslasuitRecords();
 for(const [type,input]of Object.entries(records)){
  input.extra={view:new Uint16Array([7,9]),tick:77n};const result=decodeTeslasuitRecord(type,input);input.extra.view[0]=0;
  check(result.data===result.raw.value&&result.data.extra.view[0]===7&&result.raw.documentationSnapshot==='2026-11-03');
 }
 const sensor=decodeTeslasuitRecord('TsMocapSensor',records.TsMocapSensor);check(sensor.data.timestamp===18446744073709551615n&&Object.is(sensor.data.accel.x,-0)&&Number.isNaN(sensor.data.accel.y));
 const uuid=new Uint8Array(32);uuid.set(Array(16).fill(13),8);const id=decodeTeslasuitRecord('TsDevice',{uuid:uuid.subarray(8,24)});uuid.fill(0);check(id.data.uuid.length===16&&id.data.uuid[0]===13);
 check(classifyTeslasuitStatus(-1).succeeded===false&&classifyTeslasuitStatus(-1).bits===4294967295&&classifyTeslasuitStatus(1).succeeded===true);
 check(Object.keys(teslasuitNativeFunctions).length===138&&Object.keys(teslasuitEnums).length===13&&Object.keys(teslasuitRecordSchema).length===14);
 return{recordShapes:14,recordFields:49,nativeDeclarations:138,enumGroups:13,ownedRaw:true,exactUint64:true,statusSignedness:true,typedArraySubview:true,sourceIeeeValues:true,documentationSnapshot:true,sdkLoaded:false,transportOpened:false,physicalOutput:false};
}
