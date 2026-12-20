import {createDicomWebClient,dicomAttribute,dicomTags,readDicomMultipart,parseDicomJson,type DicomAttribute,type DicomDataset,type DicomPersonName,type DicomRetrievedPart} from 'health-codec/clinical/dicomweb';
const pacs=createDicomWebClient({baseUrl:'https://pacs.example/dicomweb/',getAccessToken:async()=> 'host-token'});
const path={studyUid:'1.2.3',seriesUid:'1.2.3.4',instanceUid:'1.2.3.4.5'};
const studies=await pacs.search.studies({match:{PatientID:'host-selected',StudyDate:'20260101-20261023'},include:['StudyInstanceUID'],limit:50});const native:readonly DicomDataset[]=studies.data;void native;
const metadata=await pacs.metadata.instance(path),row=metadata.data[0];if(row){const pn=dicomAttribute(row,dicomTags.PatientName,'PN');const person:DicomPersonName|null|undefined=pn?.Value?.[0];void person?.Alphabetic;const spacing=dicomAttribute(row,dicomTags.PixelSpacing,'DS');const value:number|string|null|undefined=spacing?.Value?.[0];void value;const sq=dicomAttribute(row,'00400275','SQ');const item:DicomDataset|undefined=sq?.Value?.[0];void item;}
for await(const part of pacs.retrieve.frames(path,[1,3],{mediaType:'image/jpeg',transferSyntax:'1.2.840.10008.1.2.4.50'})){const raw:Uint8Array=part.body;const syntax:string|null=part.transferSyntax;void raw;void syntax;}
for(const ref of metadata.bulkData)for await(const part of pacs.retrieve.bulkData(ref,{authorization:'none'})){const exact:DicomRetrievedPart=part;void exact.rawHeaderBytes;}
declare const source:AsyncIterable<Uint8Array>;for await(const part of readDicomMultipart(source,'multipart/related; type="application/dicom"; boundary=host')){const bytes:Uint8Array=part.body;void bytes;}
const binary:DicomAttribute<'OB'>={vr:'OB',InlineBinary:'AA=='};void binary;
// @ts-expect-error Binary VRs cannot contain an invented numeric Value array.
const wrongBinary:DicomAttribute<'OB'>={vr:'OB',Value:[1]};
// @ts-expect-error Person-name values have named native representations, not flattened strings.
const wrongName:DicomAttribute<'PN'>={vr:'PN',Value:['SYNTHETIC']};
// @ts-expect-error Multiple competing storage forms are not one native attribute.
const wrongStorage:DicomAttribute<'OB'>={vr:'OB',InlineBinary:'AA==',BulkDataURI:'https://example.org/raw'};
// @ts-expect-error A raw SOP instance UID cannot substitute for an explicit scoped path.
pacs.retrieve.instance('1.2.3');
// @ts-expect-error Explicit bulk auth mode is required.
pacs.retrieve.bulkData(metadata.bulkData[0],{});
// @ts-expect-error No write API is exposed by this read-only integration.
pacs.store;
void wrongBinary;void wrongName;void wrongStorage;void parseDicomJson;await pacs.search.instances(path);pacs.close();
