import { createPolarAccessLinkProvider, createPolarAccessLinkClient, createPolarAccessLinkAdministration, verifyPolarAccessLinkWebhook, type PolarAccessLinkOptions } from 'health-codec/cloud/polar';
import type { CloudProvider, CloudContext } from 'health-codec/cloud';
export function consumer(options:PolarAccessLinkOptions, context:CloudContext) {
  const provider:CloudProvider=createPolarAccessLinkProvider(options);
  const client=createPolarAccessLinkClient({request:context.request,accessToken:context.credential.accessToken,userId:context.target.providerUserId!});
  const admin=createPolarAccessLinkAdministration({request:context.request,clientId:options.clientId,clientSecret:options.clientSecret});
  return {provider,client,admin,verify:verifyPolarAccessLinkWebhook};
}
