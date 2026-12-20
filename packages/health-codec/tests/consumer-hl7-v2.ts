import {parseHl7V2,hl7Field,hl7EscapeTokens,createMllpDecoder,encodeMllp,type Hl7Message} from 'health-codec/clinical/hl7-v2';
declare const bytes:Uint8Array;const decoder=createMllpDecoder({maxMessageBytes:1048576}),batch=decoder.push(bytes);
const latin=parseHl7V2(bytes,{encoding:'iso-8859-1'});
const encoding:import('health-codec/clinical/hl7-v2').Hl7Encoding=latin.encoding;void encoding;
for(const frame of batch.frames){const msg:Hl7Message=parseHl7V2(frame.payload);const field=hl7Field(msg,{segment:'OBX',field:5});if(field.presence!=='absent'){const raw:string=field.raw;const tokens=hl7EscapeTokens(raw,msg.delimiters);void tokens;}}
if(batch.status==='error'){const code:string=batch.error;void code;}
// @ts-expect-error Structural HL7 field addresses must be numeric.
hl7Field({} as Hl7Message,{segment:'OBX',field:'5'});
// @ts-expect-error No implicit unknown charset fallback.
parseHl7V2(bytes,{encoding:'utf-16'});
const original:Uint8Array=encodeMllp(bytes);void original;
import {hl7AckPolicy,hl7AckRequired,buildHl7Ack,readHl7Ack,matchHl7Ack,type Hl7AckCode,type Hl7AckDecision} from 'health-codec/clinical/hl7-v2';
declare const received:Hl7Message;
const decision:Hl7AckDecision={code:'CA',responsibility:'durably-accepted'};
const reply:Hl7Message=buildHl7Ack(received,{decision,controlId:'new-001',timestamp:'20261023120000-0700'});
const code:Hl7AckCode=readHl7Ack(reply).code;
const nativeErr:string|undefined=matchHl7Ack(received,reply).errors[0]?.raw;
void [code,nativeErr,hl7AckRequired(received,'CA'),hl7AckPolicy(received).application];
// @ts-expect-error Commit acceptance must assert the host's actual durable boundary.
buildHl7Ack(received,{decision:{code:'CA'},controlId:'new-001',timestamp:'20261023120000-0700'});
// @ts-expect-error Application acceptance cannot substitute for durable commit acceptance.
const wrong:Hl7AckDecision={code:'CA',responsibility:'application-accepted'};
void wrong;
