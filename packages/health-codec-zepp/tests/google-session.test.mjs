import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createGoogleSession } from '../server/google-session.mjs';
import { createMemoryState } from '../server/state-store.mjs';

function setup(store = createMemoryState(), extraScopes = []) {
  const state = { nonce: '', invalidNonce: false, refreshes: 0, grant: null, verification: null, holdRefresh: null };
  const oauthClient = {
    generateAuthUrl(input) { state.auth = input;state.nonce = input.nonce;return 'https://accounts.google.com/synthetic'; },
    async getToken(input) { state.grant = input;return { tokens: { access_token: 'access', refresh_token: 'refresh', id_token: 'id', expiry_date: Date.now() + 3600000, scope: 'openid email https://www.googleapis.com/auth/drive.file' } }; },
    async verifyIdToken(input) { state.verification = input;return { getPayload: () => ({ sub: 'owner', email_verified: true, email: 'owner@example.test', nonce: state.invalidNonce ? 'wrong' : state.nonce }) }; },
    setCredentials() {},
    async refreshAccessToken() { state.refreshes++;if (state.holdRefresh) await state.holdRefresh;if (state.refreshError) throw state.refreshError;return { credentials: { access_token: 'refreshed', expiry_date: Date.now() + 3600000 } }; },
  };
  const session = createGoogleSession({ clientId: 'synthetic-client', clientSecret: 'synthetic-secret', redirectUri: 'http://127.0.0.1:8789/oauth/callback', store, oauthClient, extraScopes });
  return { state, store, session };
}
test('OAuth binds one-use state, S256 verifier, identity nonce and client audience', async () => {
  const { state, session } = setup();session.begin();const auth = state.auth;
  await session.complete({ code: 'code', state: auth.state });
  assert.equal(createHash('sha256').update(state.grant.codeVerifier).digest('base64url'), auth.code_challenge);
  assert.equal(auth.code_challenge_method, 'S256');assert.equal(state.verification.audience, 'synthetic-client');
  assert.deepEqual(auth.scope, ['openid', 'email', 'https://www.googleapis.com/auth/drive.file']);
  await assert.rejects(session.complete({ code: 'code', state: auth.state }), /invalid-login-transaction/);
  session.begin();state.invalidNonce = true;await assert.rejects(session.complete({ code: 'code', state: state.auth.state }), /invalid-google-identity/);
});

test('Calendar scopes are opt-in and an incomplete Calendar grant is not accepted', async () => {
  const extra = ['https://www.googleapis.com/auth/calendar.events.owned', 'https://www.googleapis.com/auth/calendar.calendarlist.readonly'];
  const { state, session, store } = setup(createMemoryState(), extra);session.begin();
  assert.deepEqual(state.auth.scope.slice(-2), extra);
  await assert.rejects(session.complete({ code: 'code', state: state.auth.state }), /calendar-permission-not-granted/);assert.equal(await store.load(), null);
});

test('refresh failures are sanitized and retryable quota/network errors retain encrypted-session content', async () => {
  const store = createMemoryState(), saved = { credentials: { access_token: 'expired', refresh_token: 'synthetic', expiry_date: 0 }, profile: { sub: 'owner' } };await store.save(saved);
  const { state, session } = setup(store);
  for (const [error, code] of [[{ response: { status: 429, headers: { 'retry-after': '180' } } }, 'quota'], [{ code: 'ECONNRESET' }, 'temporary'], [{ response: { status: 400, data: { error: 'invalid_grant' } } }, 'sign-in-required']]) {
    state.refreshError = Object.assign(Error('sensitive-provider-detail'), error);
    await assert.rejects(session.accessToken(), failure => failure.code === code && !failure.message.includes('sensitive-provider-detail'));
    assert.deepEqual(await store.load(), saved);
  }
  state.refreshError = null;assert.equal(await session.accessToken(), 'refreshed');
});
test('refresh is single-flight, preserves refresh token, and persists before returning', async () => {
  const { state, store, session } = setup();session.begin();await session.complete({ code: 'code', state: state.auth.state });
  const saved = await store.load();saved.credentials.expiry_date = 0;await store.save(saved);
  const restored = setup(store);assert.deepEqual(await Promise.all([restored.session.accessToken(), restored.session.accessToken()]), ['refreshed', 'refreshed']);
  assert.equal(restored.state.refreshes, 1);assert.equal((await store.load()).credentials.refresh_token, 'refresh');
});
test('disconnect fences in-flight refresh and clears persisted credentials', async () => {
  const store = createMemoryState();await store.save({ credentials: { access_token: 'expired', refresh_token: 'refresh', expiry_date: 0 }, profile: { sub: 'owner' } });
  const { state, session } = setup(store);let release;state.holdRefresh = new Promise(resolve => { release = resolve; });
  const pending = session.accessToken();await new Promise(resolve => setTimeout(resolve, 0));await session.disconnect();release();
  await assert.rejects(pending, /google-session-changed/);assert.equal(await store.load(), null);
});
