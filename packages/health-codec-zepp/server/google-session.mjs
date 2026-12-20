import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
import { randomBytes, createHash } from 'node:crypto';
import { DriveError } from '../lib/google-drive.mjs';

/** Offline Google OAuth on a trusted host; no browser/watch credential copies or undocumented embedded Google login. */
export function createGoogleSession({ clientId, clientSecret, redirectUri, store, oauthClient, extraScopes = [] }) {
  if (!Array.isArray(extraScopes) || extraScopes.some(scope => !['https://www.googleapis.com/auth/calendar.events.owned', 'https://www.googleapis.com/auth/calendar.calendarlist.readonly'].includes(scope))) throw Error('invalid-google-scopes');
  let client=oauthClient;
  const getClient = () => {
    if (client) return client;
    let module;
    try { require.resolve('google-auth-library'); }
    catch { throw Object.assign(Error('Optional Google backend is not installed. npm install google-auth-library@11.3.1'), { code: 'BACKEND_MISSING', backend: 'google-auth' }); }
    try { module = require('google-auth-library'); }
    catch { throw Object.assign(Error('Optional Google backend could not load.'), { code: 'BACKEND_LOAD_FAILED', backend: 'google-auth' }); }
    client = new module.OAuth2Client({ clientId, clientSecret, redirectUri, transporterOptions: { timeout: 15000 } });
    return client;
  };
  const transactions = new Map();let current = null, refreshing = null, epoch = 0;
  const scopes = ['openid', 'email', 'https://www.googleapis.com/auth/drive.file', ...extraScopes];
  let writing = Promise.resolve();
  const storeValue = (value, generation) => {
    const task = writing.catch(() => {}).then(async () => {
      if (generation !== epoch) throw Error('google-session-changed');
      await store.save(value);
      if (generation !== epoch) throw Error('google-session-changed');
    });writing = task;return task;
  };
  const load = async () => { const generation = epoch;if (!current) { const saved = await store.load();if (generation !== epoch) throw Error('google-session-changed');current = saved; }return current; };
  async function save(credentials, profile, generation) {
    const value = { credentials, profile };await storeValue(value, generation);current = value;getClient().setCredentials(credentials);
  }
  return {
    configured: !!(clientId && clientSecret),
    begin() {
      if (!clientId || !clientSecret) throw Error('google-client-not-configured');
      const oauth=getClient();
      const now = Date.now();for (const [state, transaction] of transactions) if (transaction.expiresAt < now) transactions.delete(state);
      if (transactions.size >= 4) throw Error('too-many-login-attempts');
      const state = randomBytes(32).toString('base64url'), verifier = randomBytes(48).toString('base64url'), nonce = randomBytes(24).toString('base64url');
      transactions.set(state, { verifier, nonce, expiresAt: now + 600000 });
      return oauth.generateAuthUrl({ access_type: 'offline', scope: scopes, state, prompt: 'consent', code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url'), nonce });
    },
    async complete({ code, state }) {
      const transaction = transactions.get(state);transactions.delete(state);
      if (!transaction || transaction.expiresAt < Date.now() || typeof code !== 'string' || !code || code.length > 4096) throw Error('invalid-login-transaction');
      const generation = ++epoch;
      const { tokens } = await getClient().getToken({ code, codeVerifier: transaction.verifier, redirect_uri: redirectUri });
      if (!tokens.access_token || !tokens.id_token || !tokens.expiry_date || !tokens.refresh_token) throw Error('incomplete-google-grant');
      const ticket = await getClient().verifyIdToken({ idToken: tokens.id_token, audience: clientId });
      const payload = ticket.getPayload();
      if (generation !== epoch || !payload?.sub || payload.nonce !== transaction.nonce || payload.email_verified !== true) throw Error('invalid-google-identity');
      const granted = new Set(String(tokens.scope || '').split(' '));
      if (!granted.has('https://www.googleapis.com/auth/drive.file')) throw Error('drive-permission-not-granted');
      if (extraScopes.some(scope => !granted.has(scope))) throw Error('calendar-permission-not-granted');
      await save(tokens, { sub: payload.sub, email: payload.email, name: payload.name || payload.email }, generation);
      return { ...current.profile };
    },
    async accessToken() {
      const saved = await load();if (!saved?.credentials?.access_token) throw Error('google-sign-in-required');
      if (saved.credentials.expiry_date > Date.now() + 60000) return saved.credentials.access_token;
      if (!refreshing) {
        const generation = epoch;
        refreshing = (async () => {
          getClient().setCredentials(saved.credentials);
          let refreshed;
          try { refreshed = await getClient().refreshAccessToken(); }
          catch (error) {
            if (generation !== epoch) throw Error('google-session-changed');
            const status = error?.response?.status ?? error?.status;
            const retry = Number(error?.response?.headers?.get?.('retry-after') ?? error?.response?.headers?.['retry-after']);
            const wait = Number.isFinite(retry) && retry >= 0 ? Math.min(retry * 1000, 86400000) : undefined;
            if (status === 429) throw new DriveError('quota', 429, wait);
            if (status >= 500 || ['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', 'EAI_AGAIN', 'ENOTFOUND'].includes(error?.code)) throw new DriveError('temporary', status, wait);
            throw new DriveError('sign-in-required', 401);
          }
          const { credentials } = refreshed;
          if (generation !== epoch) throw Error('google-session-changed');
          if (!credentials.access_token || !Number.isFinite(credentials.expiry_date) || credentials.expiry_date <= Date.now()) throw Error('invalid-google-refresh');
          await save({ ...saved.credentials, ...credentials, refresh_token: credentials.refresh_token || saved.credentials.refresh_token }, saved.profile, generation);
          return current.credentials.access_token;
        })().finally(() => { refreshing = null; });
      }
      return refreshing;
    },
    async profile() { return (await load())?.profile || null; },
    async disconnect() { const generation = ++epoch;transactions.clear();current = null;client?.setCredentials({});await storeValue(null, generation); },
  };
}
