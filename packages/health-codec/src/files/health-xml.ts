import {HealthImportError, type BinaryFileSource} from './binary.js';
import {readXml, xmlRecords, type XmlAttribute, type XmlNode, type XmlReadOptions, type XmlRecord, type XmlRecordOptions} from './xml.js';
export type HealthXmlInput = BinaryFileSource | Uint8Array | Blob | string;
export type HealthXmlOptions = XmlReadOptions & XmlRecordOptions;
export interface AppleHealthRecordAttributes {
  readonly type: string; readonly sourceName: string; readonly sourceVersion?: string; readonly device?: string;
  readonly creationDate?: string; readonly startDate: string; readonly endDate: string; readonly unit?: string; readonly value?: string;
}
export type AppleHealthXmlEvent =
  | {readonly kind: 'header'; readonly attributes: readonly XmlAttribute[]}
  | (XmlRecord & {readonly kind: 'record'; readonly attributes: AppleHealthRecordAttributes})
  | (XmlRecord & {readonly kind: 'correlation' | 'workout' | 'activity-summary' | 'other'});
const attr = (node: XmlNode, name: string) => node.attributes.find(a => !a.namespaceURI && a.localName === name)?.value;
const required = (node: XmlNode, name: string) => {const value = attr(node,name); if (value === undefined) throw new HealthImportError('format'); return value;};
/** Apple export.xml only (unzip explicitly in the host). Keeps category strings, decimal text, UTC offsets, metadata, workout children and unknown top-level records unchanged. */
export async function* readAppleHealthXml(input: HealthXmlInput, options: HealthXmlOptions = {}): AsyncGenerator<AppleHealthXmlEvent> {
  let found = false, emittedHeader = false; let header: readonly XmlAttribute[] = [];
  const events = readXml(input,{...options,allowInternalDoctype:true});
  async function* checked() {for await (const e of events) {
    if(e.kind==='start'&&e.depth===0){if(e.name!=='HealthData'||e.namespaceURI)throw new HealthImportError('format',e.offset);found=true;header=e.attributes;}
    yield e;
  }}
  for await (const record of xmlRecords(checked(),e=>e.depth===1,options)) {
    if(!found)throw new HealthImportError('format');if(!emittedHeader){yield {kind:'header',attributes:header};emittedHeader=true;}const node=record.node;
    if(node.namespaceURI){yield {...record,kind:'other'};continue;}
    if(node.localName==='Record') {
      const attributes:AppleHealthRecordAttributes={type:required(node,'type'),sourceName:required(node,'sourceName'),startDate:required(node,'startDate'),endDate:required(node,'endDate'),...Object.fromEntries(['sourceVersion','device','creationDate','unit','value'].flatMap(key=>{const value=attr(node,key);return value===undefined?[]:[[key,value]];}))};
      yield {...record,kind:'record',attributes};
    }else yield {...record,kind:node.localName==='Correlation'?'correlation':node.localName==='Workout'?'workout':node.localName==='ActivitySummary'?'activity-summary':'other'};
  }
  if(!found)throw new HealthImportError('format');if(!emittedHeader)yield {kind:'header',attributes:header};
}
const GPX='http://www.topografix.com/GPX/1/1',TCX='http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2';
const GPX_EXT=new Set(['http://www.garmin.com/xmlschemas/TrackPointExtension/v1','http://www.garmin.com/xmlschemas/TrackPointExtension/v2']);
const TCX_EXT='http://www.garmin.com/xmlschemas/ActivityExtension/v2';
export interface FitnessXmlPoint {
  readonly latitude?:number; readonly longitude?:number; readonly altitudeMeters?:number;
  /** Exact ISO source text. No timezone is supplied when absent and no receipt time is substituted. */
  readonly time?:string; readonly distanceMeters?:number; readonly heartRateBpm?:number;
  readonly cadencePerMinute?:number; readonly speedMetersPerSecond?:number; readonly powerWatts?:number; readonly temperatureCelsius?:number;
}
export type FitnessXmlEvent = XmlRecord & ({readonly kind:'point';readonly point:FitnessXmlPoint;readonly segmentIndex:number;readonly containerIndex:number}|{readonly kind:'metadata'});
function children(node:XmlNode,name:string,ns:string):XmlNode[]{return node.content.filter((n):n is XmlNode=>typeof n!=='string'&&n.localName===name&&n.namespaceURI===ns);}
function scalar(node:XmlNode,name:string,ns:string):string|undefined {
  const fields=children(node,name,ns);if(fields.length>1||fields.some(n=>n.content.some(c=>typeof c!=='string')))throw new HealthImportError('format');return fields[0]?.content.join('').trim();
}
function number(text:string|undefined):number|undefined {if(text===undefined)return undefined;if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(text))throw new HealthImportError('format');const n=Number(text);if(!Number.isFinite(n))throw new HealthImportError('format');return n;}
function position(latitude:number|undefined,longitude:number|undefined) {if(latitude!==undefined&&(Math.abs(latitude)>90||longitude===undefined)||longitude!==undefined&&(Math.abs(longitude)>180||latitude===undefined))throw new HealthImportError('format');return latitude===undefined?{}:{latitude,longitude};}
function optional(key:string,value:unknown):object{return value===undefined?{}:{[key]:value};}
function descendants(node:XmlNode,match:(n:XmlNode)=>boolean):XmlNode[]{const result:XmlNode[]=[];for(const child of node.content)if(typeof child!=='string'){if(match(child))result.push(child);result.push(...descendants(child,match));}return result;}
function uniqueExtension(node:XmlNode,name:string,namespaces:Set<string>):number|undefined {const found=descendants(node,n=>n.localName===name&&namespaces.has(n.namespaceURI));if(found.length>1||found.some(n=>n.content.some(c=>typeof c!=='string')))throw new HealthImportError('format');return number(found[0]?.content.join('').trim());}
/** GPX1.1 points and bounded metadata subtrees. Retains segment/container boundaries and every point's complete raw XML/extensions; no track flattening or time interpolation. Use readXml for arbitrary extension-level events. */
export async function* readGpx(input:HealthXmlInput,options:HealthXmlOptions={}):AsyncGenerator<FitnessXmlEvent>{
  let root=false,containerIndex=-1,segmentIndex=-1;
  const events=readXml(input,options);
  async function* checked(){for await(const e of events){if(e.kind==='start'){
    if(e.depth===0){if(e.localName!=='gpx'||e.namespaceURI!==GPX)throw new HealthImportError('unsupported',e.offset);root=true;}
    if(e.namespaceURI===GPX&&(e.localName==='trk'||e.localName==='rte')){containerIndex++;segmentIndex=-1;}
    if(e.namespaceURI===GPX&&e.localName==='trkseg')segmentIndex++;
  }yield e;}}
  for await(const record of xmlRecords(checked(),e=>e.namespaceURI===GPX&&(['trkpt','rtept','wpt','metadata'].includes(e.localName)||e.depth===2&&!['trkseg','rtept'].includes(e.localName)),options)){
    const n=record.node;if(!['trkpt','rtept','wpt'].includes(n.localName)){yield {...record,kind:'metadata'};continue;}
    const latitude=number(required(n,'lat')),longitude=number(required(n,'lon'));
    const point:FitnessXmlPoint={...position(latitude,longitude),...optional('altitudeMeters',number(scalar(n,'ele',GPX))),...optional('time',scalar(n,'time',GPX)),...optional('heartRateBpm',uniqueExtension(n,'hr',GPX_EXT)),...optional('cadencePerMinute',uniqueExtension(n,'cad',GPX_EXT)),...optional('temperatureCelsius',uniqueExtension(n,'atemp',GPX_EXT))};
    yield {...record,kind:'point',point,containerIndex,segmentIndex:n.localName==='trkpt'?segmentIndex:-1};
  }if(!root)throw new HealthImportError('format');
}
/** Garmin TCXv2 Trackpoint and lap/metadata records. Core position/HR/cadence and ActivityExtension/v2 speed/power are projected; all other extensions remain in rawXml/node. */
export async function* readTcx(input:HealthXmlInput,options:HealthXmlOptions={}):AsyncGenerator<FitnessXmlEvent>{
  let root=false,containerIndex=-1,segmentIndex=-1;
  async function* checked(){for await(const e of readXml(input,options)){if(e.kind==='start'){
    if(e.depth===0){if(e.localName!=='TrainingCenterDatabase'||e.namespaceURI!==TCX)throw new HealthImportError('unsupported',e.offset);root=true;}
    if(e.namespaceURI===TCX&&['Activity','Course'].includes(e.localName)){containerIndex++;segmentIndex=-1;}
    if(e.namespaceURI===TCX&&e.localName==='Track')segmentIndex++;
  }yield e;}}
  for await(const record of xmlRecords(checked(),e=>e.namespaceURI===TCX&&(['Trackpoint','Creator','Author','Id','Notes','CoursePoint'].includes(e.localName)||e.depth>=3&&['TotalTimeSeconds','DistanceMeters','Calories','MaximumSpeed','Intensity','TriggerMethod','Name'].includes(e.localName)),options)){
    const n=record.node;if(n.localName!=='Trackpoint'){yield {...record,kind:'metadata'};continue;}
    const positions=children(n,'Position',TCX),hearts=children(n,'HeartRateBpm',TCX);if(positions.length>1||hearts.length>1)throw new HealthImportError('format');
    const point:FitnessXmlPoint={...position(positions[0]?number(scalar(positions[0],'LatitudeDegrees',TCX)):undefined,positions[0]?number(scalar(positions[0],'LongitudeDegrees',TCX)):undefined),...optional('time',scalar(n,'Time',TCX)),...optional('altitudeMeters',number(scalar(n,'AltitudeMeters',TCX))),...optional('distanceMeters',number(scalar(n,'DistanceMeters',TCX))),...optional('heartRateBpm',hearts[0]?number(scalar(hearts[0],'Value',TCX)):undefined),...optional('cadencePerMinute',number(scalar(n,'Cadence',TCX))),...optional('speedMetersPerSecond',uniqueExtension(n,'Speed',new Set([TCX_EXT]))),...optional('powerWatts',uniqueExtension(n,'Watts',new Set([TCX_EXT])))};
    yield {...record,kind:'point',point,containerIndex,segmentIndex};
  }if(!root)throw new HealthImportError('format');
}
