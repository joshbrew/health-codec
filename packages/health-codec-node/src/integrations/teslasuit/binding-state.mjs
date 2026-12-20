// Internal ownership only; importing a selected entry never loads an optional native dependency.
const bindings=new WeakMap();
export function rememberBinding(binding,ffi,asyncApi){bindings.set(binding,{ffi,asyncApi});return binding;}
export function bindingState(binding){return bindings.get(binding);}
