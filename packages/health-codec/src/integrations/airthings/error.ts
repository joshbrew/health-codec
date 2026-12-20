export type AirthingsCode='input'|'format'|'version'|'identity'|'ownership'|'busy'|'closed'|'aborted'|'deadline'|'transport'|'unsupported'|'capacity';
/** One shared error identity for isolated Wave and Atom entries. No native payload/identifier is included. */
export class AirthingsError extends Error{declare readonly closeResult?:{readonly forced:boolean};constructor(readonly code:AirthingsCode){super(`Airthings ${code}`);this.name='AirthingsError';}}
