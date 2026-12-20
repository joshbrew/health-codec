export type HaplyErrorCode='input'|'format'|'capacity'|'unsupported'|'aborted'|'deadline'|'busy'|'closed'|'source'|'identity'|'callback';
/** Sanitized diagnostics contain no source messages,endpoint names or participant data. */
export class HaplyError extends Error {
  constructor(readonly code:HaplyErrorCode){super('Haply protocol: '+code);this.name='HaplyError';}
}
