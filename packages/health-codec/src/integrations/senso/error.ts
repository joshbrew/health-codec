export class SensoError extends Error{
 constructor(readonly code:'input'|'format'|'capacity'|'truncated'|'closed'){
  super('Senso: '+code);this.name='SensoError';
 }
}
