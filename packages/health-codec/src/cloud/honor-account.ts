/** Optional confidential HONOR account and scheduler adapter; native reads remain separately selectable. */
export { createHonorOAuth, honorAccountOrigin, honorReadScopes } from '../integrations/honor/cloud/auth.js';
export type { HonorOAuth, HonorOAuthOptions, HonorTokenInfo, HonorTokenResult } from '../integrations/honor/cloud/auth.js';
export { createHonorProvider } from '../integrations/honor/cloud/provider.js';
export type { HonorFeed, HonorFeedResult, HonorProviderOptions } from '../integrations/honor/cloud/provider.js';
