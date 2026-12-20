import {createConcept2Provider,createConcept2DataClient,createConcept2PublicClient,createConcept2FileClient,parseConcept2WebhookHint} from 'health-codec/cloud/concept2';
import type {Concept2Options,Concept2Export,Concept2ResultQuery} from 'health-codec/cloud/concept2';
import type {CloudEngine,CloudProvider,CloudContext} from 'health-codec/cloud';
export const provider=(options:Concept2Options):CloudProvider=>createConcept2Provider(options);
export const client=(ctx:CloudContext)=>createConcept2DataClient({environment:'sandbox',accessToken:ctx.credential.accessToken,request:ctx.request});
export const query:Concept2ResultQuery={type:'rower',updatedAfter:'2026-10-21 00:00:00'},format:Concept2Export='fit';
export const publicClient=createConcept2PublicClient,files=createConcept2FileClient,hint=parseConcept2WebhookHint;
export const recheck=(engine:CloudEngine)=>engine.enqueueObject({principalId:'owner',accountId:'account',metric:'results',objectId:'42'});
