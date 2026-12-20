import {createWahooProvider,createWahooDataClient,createWahooFileClient,readWahooPlan,parseWahooWebhookHint,wahooReadScopes} from 'health-codec/cloud/wahoo';
import type {WahooOptions,WahooFileKind} from 'health-codec/cloud/wahoo';
import type {CloudProvider,CloudContext,CloudEngine} from 'health-codec/cloud';
export function provider(options:WahooOptions):CloudProvider{return createWahooProvider(options);}
export function client(ctx:CloudContext){return createWahooDataClient({request:ctx.request,accessToken:ctx.credential.accessToken,providerUserId:ctx.target.providerUserId});}
export const scopes=wahooReadScopes,files=createWahooFileClient,plan=readWahooPlan,hints=parseWahooWebhookHint;
export const kind:WahooFileKind='activity-fit';
export function purge(engine:CloudEngine){return engine.purgeAccount({principalId:'owner',accountId:'account'});}
