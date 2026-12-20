/** Shared by explicit schema-generation tooling; no runtime/API dependency. */
export function modelIntegrationPath(provider) {
  const owner=provider.startsWith('nightscout-')?'nightscout':provider==='google-health-beta'?'google-health':provider==='polar-accesslink'?'polar':provider.startsWith('garmin-')?'garmin':provider;
  if(!/^[a-z][a-z0-9-]*$/.test(owner)||!/^[a-z][a-z0-9-]*$/.test(provider))throw new TypeError('Invalid integration model owner');
  return `src/integrations/${owner}/cloud/expected-${provider}.ts`;
}
