import { createGarminBusinessAccountProvider, createGarminBusinessAccountClient, garminBusinessScopes } from 'health-codec/cloud/garmin/business';
import type { CloudContext, CloudProvider } from 'health-codec/cloud';
export function consume(ctx:CloudContext){
  const provider:CloudProvider=createGarminBusinessAccountProvider({clientId:'synthetic-client',clientSecret:'synthetic-secret',redirectUri:'https://host.example/callback'});
  const client=createGarminBusinessAccountClient({request:ctx.request,accessToken:ctx.credential.accessToken});
  return {provider,scopes:garminBusinessScopes,identity:client.identity(),permissions:client.permissions()};
}
