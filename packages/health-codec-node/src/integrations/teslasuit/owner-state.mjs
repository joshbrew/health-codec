// Internal connection capability. The output entry cannot be attached to an arbitrary pointer/provider.
const owners=new WeakMap();
export function rememberOwner(connection,state){owners.set(connection,state);return connection;}
export function ownerState(connection){return owners.get(connection);}
