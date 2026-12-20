// Private per-worker ownership registry: includes native sessions still being initialized.
const sessions = new Set();
export const trackNativeSession = (session) => sessions.add(session);
export const untrackNativeSession = (session) => sessions.delete(session);
export async function closeOwnedNativeSessions() {
  const results = await Promise.allSettled([...sessions].map((session) => session.close()));
  if (results.some((r) => r.status !== 'fulfilled' || r.value.forced))
    throw new Error('Native cleanup unconfirmed');
}
