import { createCloudEngine, CloudError, type CloudProvider, type CloudStore, type CloudStoreOperations, type Json } from 'health-codec/cloud';
import { createNodeCloudStore, type NodeCloudStoreOptions } from 'health-codec/cloud/node';
import { createWithingsProvider, type WithingsOptions } from 'health-codec/cloud/withings';
export const withingsConsumer = (options: WithingsOptions): CloudProvider => createWithingsProvider(options);
import { createOuraProvider, createOuraSandboxProvider, createOuraSubscriptionClient, createOuraDataClient, answerOuraWebhookChallenge, type OuraOptions, type OuraReadOptions } from 'health-codec/cloud/oura';
export const ouraConsumer = (options: OuraOptions): CloudProvider => createOuraProvider(options);
export const ouraSandboxConsumer = (options: OuraReadOptions): CloudProvider => createOuraSandboxProvider(options);
export const ouraSubscriptions = createOuraSubscriptionClient;
export const ouraChallenge = answerOuraWebhookChallenge;
export const ouraDataClient = createOuraDataClient;
import { createWhoopProvider, createWhoopDataClient, revokeWhoopAccess, type WhoopOptions } from 'health-codec/cloud/whoop';
import { createWhoopPartnerReadClient, verifyWhoopPartnerWebhook } from 'health-codec/cloud/whoop/partner';
export const whoopConsumer = (options: WhoopOptions): CloudProvider => createWhoopProvider(options);
export const whoopClient = createWhoopDataClient;
export const whoopRevoke = revokeWhoopAccess;
export const whoopPartner = createWhoopPartnerReadClient;
export const whoopPartnerSignature = verifyWhoopPartnerWebhook;

// Compile-only consumer fixture: verifies public exports and the generic storage contract.
export async function consumer(provider: CloudProvider, options: NodeCloudStoreOptions) {
  const nodeStore = await createNodeCloudStore(options);
  const store: CloudStore = nodeStore;
  const invoke = <K extends keyof CloudStoreOperations>(operation: K, input: CloudStoreOperations[K]['input']) => store.invoke(operation, input);
  const stats: { accounts: number; records: number } = await invoke('stats', {});
  const engine = createCloudEngine({ providers: [provider], store, authorize({ target, principalId }) {
    if (principalId !== undefined && principalId !== target.ownerId) throw new CloudError('forbidden');
  } });
  const description: Json = engine.describeProvider(provider.id) as unknown as Json;
  await engine.beginAuthorization({ principalId: 'owner', target: { id: 'account', providerId: provider.id, environment: provider.environment, ownerId: 'owner', targetUserId: 'participant' }, replaceGeneration: 'previous-generation' });
  await engine.stop(); await nodeStore.close(); return { stats, description };
}
