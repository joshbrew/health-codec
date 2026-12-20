import {createFhirClient,fhirDevice,type Observation,type DiagnosticReport,type Device,type FhirResourceMap} from 'health-codec/clinical/fhir';
import {createEpicFhirClient} from 'health-codec/clinical/epic';
import {createSmartClient,createSmartTokenProvider} from 'health-codec/clinical/smart';
import {createHealthApi} from 'health-codec/api';
const native=createFhirClient({baseUrl:'https://ehr.example/FHIR/R4',getAccessToken:async()=> 'host-token'});
const o=await native.read('Observation','obs');const value:number|undefined=o.data.valueQuantity?.value;void value;
const report:DiagnosticReport=(await native.read('DiagnosticReport','report')).data;const attachments=report.presentedForm;void attachments;
const device:Device=(await native.read('Device','device')).data;void device.udiCarrier;
// @ts-expect-error Resource names use exact R4 names.
native.read('Observations','x');
const board=createHealthApi({ehr:fhirDevice(native,{patientId:'patient',metrics:{heartRate:{code:'http://loinc.org|8867-4'}}})}).device('ehr');
const r=await board.getHeartRate({date:['ge2026-01-01','lt2026-02-01']});if(r.status==='ok'){const obs:readonly Observation[]=r.data.heartRate;const json:string=r.raw.rawText;void obs;void json;}
// @ts-expect-error Patient-resource lookup cannot be overridden by observation mappings.
fhirDevice(native,{patientId:'p',metrics:{profile:{code:'x'}}});
const specific=board.api.read('MedicationRequest','rx');void specific;
const profile=await board.getProfile();void profile;
const smart=createSmartClient({baseUrl:'https://ehr.example/FHIR/R4',clientId:'registered-app'});const pending=await smart.begin({redirectUri:'https://app.example/return',scopes:['patient/Observation.rs']});const token=await smart.exchange({code:'host-callback',state:pending.transaction.state});const patient:string|undefined=token.data.patient;void patient;
const epic=createEpicFhirClient({baseUrl:'https://ehr.example/FHIR/R4'});void epic;
const access=createSmartTokenProvider({obtain:signal=>smart.refresh({refreshToken:'host-stored-refresh'}, {signal})});const another=createFhirClient({baseUrl:'https://ehr.example/FHIR/R4',getAccessToken:access.getAccessToken});void another;
type EveryResource=FhirResourceMap[keyof FhirResourceMap];declare const resource:EveryResource;const name:string=resource.resourceType;void name;
