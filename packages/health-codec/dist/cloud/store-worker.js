// src/cloud/store-worker.mjs
import { parentPort, workerData } from "node:worker_threads";
import { DatabaseSync } from "node:sqlite";
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";
import { CloudError } from "./helpers.js";
var options = workerData;
var key = Buffer.from(options.encryptionKey);
options.encryptionKey.fill(0);
var aad = (...parts) => JSON.stringify(parts);
var db;
var fail = (code) => {
  throw new CloudError(code);
};
var seal = (value, aad2) => {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(aad2));
  const clear = Buffer.from(JSON.stringify(value));
  try {
    return Buffer.concat([iv, cipher.update(clear), cipher.final(), cipher.getAuthTag()]);
  } finally {
    clear.fill(0);
  }
};
var unseal = (value, aad2) => {
  const buffer = Buffer.from(value), decipher = createDecipheriv("aes-256-gcm", key, buffer.subarray(0, 12));
  decipher.setAAD(Buffer.from(aad2));
  decipher.setAuthTag(buffer.subarray(-16));
  const clear = Buffer.concat([decipher.update(buffer.subarray(12, -16)), decipher.final()]);
  try {
    return JSON.parse(clear.toString("utf8"));
  } finally {
    clear.fill(0);
  }
};
var sql = /* @__PURE__ */ new Map();
var statement = (query) => {
  let prepared = sql.get(query);
  if (!prepared) {
    prepared = db.prepare(query);
    sql.set(query, prepared);
  }
  return prepared;
};
var get = (query, ...args) => statement(query).get(...args);
var all = (query, ...args) => statement(query).all(...args);
var run = (query, ...args) => statement(query).run(...args);
var tx = (callback) => {
  db.exec("BEGIN IMMEDIATE");
  try {
    const value = callback();
    db.exec("COMMIT");
    return value;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
};
var count = (table) => Number(get(`SELECT count(*) AS n FROM ${table}`).n);
var publicAccount = (row) => row ? { ...JSON.parse(row.public), status: row.status, scopes: JSON.parse(row.scopes), refreshPending: Boolean(row.refresh_pending), verificationPending: Boolean(row.verification_pending) } : null;
var accountRow = (id) => get("SELECT * FROM accounts WHERE id=?", id);
var granted = (metric, account) => metric && metric.scopes.every((scope) => account.scopes.includes(scope)) && (!metric.anyScopes?.length || metric.anyScopes.some((scope) => account.scopes.includes(scope)));
function guard(job, now) {
  const row = accountRow(job.account.id);
  if (!row || row.generation !== job.account.generation || row.status !== "active" || row.lease_id !== job.leaseId || row.lease_until <= now) fail("stale");
  return row;
}
function writeRecords(account, metric, records, nowMs) {
  const fresh = records.reduce((sum, record) => sum + (get("SELECT seq FROM records WHERE account_id=? AND metric=? AND record_id=?", account.id, metric, record.id) ? 0 : 1), 0);
  if (count("records") + fresh > options.maxRecords) fail("capacity");
  let seq = Number(get("SELECT value FROM metadata WHERE key='sequence'").value), storedBytes = Number(get("SELECT value FROM metadata WHERE key='record-bytes'").value);
  for (const record of records) {
    const value = { ...record, source: { transport: "cloud", providerId: account.providerId, providerUserId: account.providerUserId, accountId: account.id, generation: account.generation, ownerId: account.ownerId, targetUserId: account.targetUserId, environment: account.environment }, metric, receivedTimeMs: nowMs };
    const encrypted = seal(value, aad("record", account.id, metric, record.id)), oldBytes = get("SELECT length(payload) AS bytes FROM records WHERE account_id=? AND metric=? AND record_id=?", account.id, metric, record.id)?.bytes ?? 0;
    storedBytes += encrypted.length - oldBytes;
    if (storedBytes > options.maxRecordBytes) fail("capacity");
    run("INSERT INTO records(account_id,metric,record_id,seq,payload) VALUES(?,?,?,?,?) ON CONFLICT(account_id,metric,record_id) DO UPDATE SET seq=excluded.seq,payload=excluded.payload", account.id, metric, record.id, ++seq, encrypted);
  }
  run("UPDATE metadata SET value=? WHERE key='sequence'", String(seq));
  run("UPDATE metadata SET value=? WHERE key='record-bytes'", String(storedBytes));
}
function enqueue(account, metric, now, minInterval, interval, objectOnly = false) {
  if (interval === null) {
    run("DELETE FROM jobs WHERE account_id=? AND metric=?", account.id, metric);
    return;
  }
  const version = Number(get("SELECT value FROM metadata WHERE key='job-sequence'").value) + 1;
  run("UPDATE metadata SET value=? WHERE key='job-sequence'", String(version));
  const old = get("SELECT * FROM jobs WHERE account_id=? AND metric=?", account.id, metric);
  const checkpoint = get("SELECT last_success FROM checkpoints WHERE account_id=? AND metric=?", account.id, metric);
  const due = Math.max(now, (checkpoint?.last_success ?? 0) + (checkpoint ? minInterval : 0));
  if (old) {
    const every = interval === void 0 ? old.interval_ms : interval;
    run("UPDATE jobs SET version=?, due=CASE WHEN attempts>0 OR code IS NOT NULL THEN max(due,?) ELSE min(due,?) END, state='pending', interval_ms=?,history_requested=max(history_requested,?) WHERE account_id=? AND metric=?", version, due, due, every, objectOnly ? 0 : 1, account.id, metric);
  } else {
    if (count("jobs") >= options.maxJobs) fail("capacity");
    run("INSERT INTO jobs(account_id,metric,generation,due,version,attempts,state,interval_ms,history_requested) VALUES(?,?,?,?,?,0,'pending',?,?)", account.id, metric, account.generation, due, version, interval ?? null, objectOnly ? 0 : 1);
  }
}
var operations = {
  createAccount({ account, credential, replaceGeneration }) {
    return tx(() => {
      const existing = accountRow(account.id);
      if (existing) {
        const old = publicAccount(existing);
        if (!replaceGeneration || old.generation !== replaceGeneration || old.status === "active" || old.providerId !== account.providerId || old.providerUserId !== account.providerUserId || old.ownerId !== account.ownerId || old.targetUserId !== account.targetUserId || old.environment !== account.environment) fail("forbidden");
        run("DELETE FROM jobs WHERE account_id=?", account.id);
        run("DELETE FROM checkpoints WHERE account_id=?", account.id);
        run("DELETE FROM object_notifications WHERE account_id=?", account.id);
        run("DELETE FROM accounts WHERE id=?", account.id);
      } else if (replaceGeneration || count("accounts") >= options.maxAccounts) fail("capacity");
      run("INSERT INTO accounts(id,provider,subject,generation,status,scopes,public,credential,refresh_pending,verification_pending) VALUES(?,?,?,?,?,?,?,?,0,0)", account.id, account.providerId, account.providerUserId, account.generation, account.status, JSON.stringify(account.scopes), JSON.stringify(account), seal(credential, aad("credential", account.id, account.generation)));
    });
  },
  getAccount({ id }) {
    return publicAccount(accountRow(id));
  },
  getCredential({ id, generation }) {
    const row = accountRow(id);
    return row?.generation === generation && row.status === "active" && row.credential ? unseal(row.credential, aad("credential", id, generation)) : null;
  },
  putOAuth({ transaction, nowMs }) {
    return tx(() => {
      run("DELETE FROM oauth WHERE expires<=?", nowMs);
      if (count("oauth") >= options.maxOAuthTransactions) fail("capacity");
      run("INSERT INTO oauth(state,provider,principal,expires,payload) VALUES(?,?,?,?,?)", transaction.state, transaction.target.providerId, transaction.principalId, transaction.expiresAtMs, seal(transaction, aad("oauth", transaction.state)));
    });
  },
  takeOAuth({ state, providerId, principalId, nowMs }) {
    return tx(() => {
      const row = get("SELECT * FROM oauth WHERE state=? AND provider=? AND principal=?", state, providerId, principalId);
      if (!row) return null;
      run("DELETE FROM oauth WHERE state=?", state);
      return row.expires > nowMs ? unseal(row.payload, aad("oauth", state)) : null;
    });
  },
  enqueue({ accountId, generation, metric, nowMs, minIntervalMs, intervalMs }) {
    return tx(() => {
      const account = publicAccount(accountRow(accountId));
      if (!account || account.status !== "active" || account.generation !== generation) fail("stale");
      enqueue(account, metric, nowMs, minIntervalMs, intervalMs);
    });
  },
  webhookAccounts({ providerId, providerUserId }) {
    const accounts = all("SELECT * FROM accounts WHERE provider=? AND subject=? AND status='active' LIMIT 1001", providerId, providerUserId);
    if (accounts.length > 1e3) fail("capacity");
    return accounts.map(publicAccount);
  },
  enqueueObject({ accountId, generation, metric, objectId, nowMs, minIntervalMs }) {
    return tx(() => {
      const account = publicAccount(accountRow(accountId));
      if (!account || account.status !== "active" || account.generation !== generation) fail("stale");
      const old = get("SELECT * FROM object_notifications WHERE account_id=? AND metric=? AND object_id=?", accountId, metric, objectId);
      if (!old && count("object_notifications") >= options.maxRecords) fail("capacity");
      if (!old?.payload && Number(get("SELECT count(*) AS n FROM object_notifications WHERE payload IS NOT NULL").n) >= options.maxJobs) fail("capacity");
      const notification = { objectId, eventTimeMs: nowMs, deleted: false };
      const payload = seal(notification, aad("object", accountId, generation, metric, objectId));
      run("INSERT INTO object_notifications(account_id,metric,object_id,event_at,deleted,version,payload) VALUES(?,?,?,?,0,?,?) ON CONFLICT(account_id,metric,object_id) DO UPDATE SET event_at=excluded.event_at,deleted=0,version=excluded.version,payload=excluded.payload", accountId, metric, objectId, nowMs, randomUUID(), payload);
      enqueue(account, metric, nowMs, minIntervalMs, void 0, true);
    });
  },
  webhook({ providerId, event, nowMs, metrics, authorized }) {
    return tx(() => {
      run("DELETE FROM events WHERE expires<=?", nowMs);
      if (get("SELECT event_id FROM events WHERE provider=? AND event_id=?", providerId, event.id)) return { duplicate: true, queued: 0 };
      if (count("events") >= options.maxEvents) fail("capacity");
      let queued = 0;
      const policies = new Map(authorized.map((item) => [item.accountId, item]));
      for (const row of all("SELECT * FROM accounts WHERE provider=? AND subject=? AND status='active'", providerId, event.providerUserId)) {
        const account = publicAccount(row);
        const policy = policies.get(account.id);
        if (policy?.generation !== account.generation) continue;
        for (const metric of event.metrics) if (policy.metrics.includes(metric) && granted(metrics[metric], account)) {
          enqueue(account, metric, nowMs, metrics[metric].minIntervalMs);
          queued++;
        }
        for (const item of event.records ?? []) if (policy.metrics.includes(item.metric) && granted(metrics[item.metric], account)) writeRecords(account, item.metric, [item.record], nowMs);
        for (const item of event.objects ?? []) if (policy.metrics.includes(item.metric) && granted(metrics[item.metric], account)) {
          const n = item.notification, old = get("SELECT * FROM object_notifications WHERE account_id=? AND metric=? AND object_id=?", account.id, item.metric, n.objectId);
          if (old && (old.event_at > n.eventTimeMs || old.event_at === n.eventTimeMs && old.deleted && !n.deleted)) continue;
          if (!old && count("object_notifications") >= options.maxRecords) fail("capacity");
          if (!old?.payload && Number(get("SELECT count(*) AS n FROM object_notifications WHERE payload IS NOT NULL").n) >= options.maxJobs) fail("capacity");
          const payload = seal(n, aad("object", account.id, account.generation, item.metric, n.objectId));
          run("INSERT INTO object_notifications(account_id,metric,object_id,event_at,deleted,version,payload) VALUES(?,?,?,?,?,?,?) ON CONFLICT(account_id,metric,object_id) DO UPDATE SET event_at=excluded.event_at,deleted=excluded.deleted,version=excluded.version,payload=excluded.payload", account.id, item.metric, n.objectId, n.eventTimeMs, n.deleted ? 1 : 0, event.id, payload);
          enqueue(account, item.metric, nowMs, metrics[item.metric].minIntervalMs, void 0, true);
          queued++;
        }
      }
      run("INSERT INTO events(provider,event_id,expires) VALUES(?,?,?)", providerId, event.id, nowMs + 864e5);
      return { duplicate: false, queued };
    });
  },
  claim({ nowMs, leaseId, leaseUntilMs, maxConcurrency, providers }) {
    return tx(() => {
      if (Number(get("SELECT count(*) AS n FROM accounts WHERE lease_until>?", nowMs).n) >= maxConcurrency) return null;
      const policy = new Map(providers.map((p) => [p.providerId, p.maxConcurrency]));
      const candidates = all("SELECT jobs.*,accounts.provider FROM jobs JOIN accounts ON accounts.id=jobs.account_id WHERE jobs.state='pending' AND jobs.due<=? AND accounts.status='active' AND (accounts.lease_until IS NULL OR accounts.lease_until<=?) AND accounts.provider IN (SELECT value FROM json_each(?)) AND NOT EXISTS(SELECT 1 FROM gates WHERE key='app:'||accounts.provider AND until_ms>?) AND (SELECT count(*) FROM accounts AS busy WHERE busy.provider=accounts.provider AND busy.lease_until>?) < (SELECT json_extract(value,'$.maxConcurrency') FROM json_each(?) WHERE json_extract(value,'$.providerId')=accounts.provider) ORDER BY jobs.due,jobs.account_id,jobs.metric LIMIT 1", nowMs, nowMs, JSON.stringify(providers.map((p) => p.providerId)), nowMs, nowMs, JSON.stringify(providers));
      for (const row of candidates) {
        const gate = get("SELECT until_ms FROM gates WHERE key=?", `app:${row.provider}`);
        if (gate?.until_ms > nowMs) continue;
        if (Number(get("SELECT count(*) AS n FROM accounts WHERE provider=? AND lease_until>?", row.provider, nowMs).n) >= policy.get(row.provider)) continue;
        const account = publicAccount(accountRow(row.account_id));
        run("UPDATE accounts SET lease_id=?,lease_until=? WHERE id=?", leaseId, leaseUntilMs, account.id);
        const checkpoint = get("SELECT payload FROM checkpoints WHERE account_id=? AND metric=?", account.id, row.metric);
        const notification = get("SELECT * FROM object_notifications WHERE account_id=? AND metric=? AND payload IS NOT NULL ORDER BY event_at,object_id LIMIT 1", account.id, row.metric);
        return { account, metric: row.metric, leaseId, version: row.version, attempts: row.attempts, intervalMs: row.interval_ms, cursor: checkpoint ? unseal(checkpoint.payload, aad("cursor", account.id, row.metric, account.generation)) : null, ...notification ? { notification: unseal(notification.payload, aad("object", account.id, account.generation, row.metric, notification.object_id)), notificationVersion: notification.version } : {} };
      }
      return null;
    });
  },
  reserve({ accountId, generation, leaseId, providerId, nowMs, rate }) {
    return tx(() => {
      if (generation !== void 0 || leaseId !== void 0) guard({ account: { id: accountId, generation }, leaseId }, nowMs);
      run("DELETE FROM windows WHERE expires<=?", nowMs);
      const appKey = `app:${providerId}`, accountKey = aad("account", providerId, accountId);
      let next = 0;
      for (const name of [appKey, accountKey]) next = Math.max(next, get("SELECT until_ms FROM gates WHERE key=?", name)?.until_ms ?? 0);
      const reservations = [];
      for (const [scope, windows] of [[appKey, rate.app], [accountKey, rate.account ?? []]]) for (const window of windows) {
        const start = Math.floor(nowMs / window.windowMs) * window.windowMs, expires = start + window.windowMs;
        const key2 = aad(scope, window.windowMs, start), used = get("SELECT used FROM windows WHERE key=?", key2)?.used ?? 0;
        if (used >= window.limit) next = Math.max(next, expires);
        reservations.push({ key: key2, expires });
      }
      if (next > nowMs) return next;
      const newWindows = reservations.reduce((sum, entry) => sum + (get("SELECT key FROM windows WHERE key=?", entry.key) ? 0 : 1), 0);
      if (count("windows") + newWindows > options.maxAccounts * 16 + options.maxOAuthTransactions * 16 + 2048) fail("capacity");
      for (const reservation of reservations) run("INSERT INTO windows(key,used,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET used=used+1", reservation.key, reservation.expires);
      if (rate.minRequestSpacingMs) run("INSERT INTO gates(key,until_ms) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET until_ms=max(until_ms,excluded.until_ms)", appKey, nowMs + rate.minRequestSpacingMs);
      return null;
    });
  },
  deferProvider({ providerId, untilMs }) {
    run("INSERT INTO gates(key,until_ms) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET until_ms=max(until_ms,excluded.until_ms)", `app:${providerId}`, untilMs);
  },
  markRefreshing({ job, nowMs }) {
    return tx(() => {
      const row = guard(job, nowMs);
      if (row.refresh_pending) fail("stale");
      run("UPDATE accounts SET refresh_pending=1 WHERE id=?", job.account.id);
    });
  },
  replaceCredential({ job, credential, nowMs }) {
    return tx(() => {
      guard(job, nowMs);
      run("UPDATE accounts SET credential=?,scopes=?,refresh_pending=0,verification_pending=1 WHERE id=?", seal(credential, aad("credential", job.account.id, job.account.generation)), JSON.stringify(credential.scopes), job.account.id);
    });
  },
  confirmCredential({ job, scopes, nowMs }) {
    return tx(() => {
      guard(job, nowMs);
      run("UPDATE accounts SET scopes=?,verification_pending=0 WHERE id=?", JSON.stringify(scopes), job.account.id);
    });
  },
  cancelRefresh({ job, nowMs }) {
    return tx(() => {
      guard(job, nowMs);
      run("UPDATE accounts SET refresh_pending=0 WHERE id=?", job.account.id);
    });
  },
  commitPage({ job, page, nowMs, minIntervalMs }) {
    return tx(() => {
      const account = publicAccount(guard(job, nowMs)), currentJob = get("SELECT * FROM jobs WHERE account_id=? AND metric=?", account.id, job.metric);
      if (!currentJob || currentJob.generation !== account.generation || currentJob.version < job.version) fail("stale");
      if (job.notification) {
        const n = get("SELECT version FROM object_notifications WHERE account_id=? AND metric=? AND object_id=?", account.id, job.metric, job.notification.objectId);
        if (n?.version === job.notificationVersion) {
          writeRecords(account, job.metric, page.records, nowMs);
          run("UPDATE object_notifications SET payload=NULL,deleted=? WHERE account_id=? AND metric=? AND object_id=?", page.records[0]?.deleted ? 1 : 0, account.id, job.metric, job.notification.objectId);
        }
        const pending2 = get("SELECT 1 FROM object_notifications WHERE account_id=? AND metric=? AND payload IS NOT NULL LIMIT 1", account.id, job.metric);
        if (pending2 || currentJob.history_requested || currentJob.interval_ms !== null) run("UPDATE jobs SET due=?,attempts=0,state='pending',code=NULL,history_requested=max(history_requested,?) WHERE account_id=? AND metric=?", pending2 || currentJob.history_requested ? nowMs : nowMs + Math.max(minIntervalMs, currentJob.interval_ms), currentJob.interval_ms !== null ? 1 : 0, account.id, job.metric);
        else run("DELETE FROM jobs WHERE account_id=? AND metric=?", account.id, job.metric);
        run("UPDATE accounts SET lease_id=NULL,lease_until=NULL WHERE id=?", account.id);
        return;
      }
      writeRecords(account, job.metric, page.records.filter((record) => {
        const n = get("SELECT deleted,payload FROM object_notifications WHERE account_id=? AND metric=? AND object_id=?", account.id, job.metric, record.id);
        return !n || !n.deleted && !n.payload;
      }), nowMs);
      run("INSERT INTO checkpoints(account_id,metric,last_success,payload) VALUES(?,?,?,?) ON CONFLICT(account_id,metric) DO UPDATE SET last_success=excluded.last_success,payload=excluded.payload", account.id, job.metric, nowMs, seal(page.cursor, aad("cursor", account.id, job.metric, account.generation)));
      const dirty = currentJob.version !== job.version;
      const pending = get("SELECT 1 FROM object_notifications WHERE account_id=? AND metric=? AND payload IS NOT NULL LIMIT 1", account.id, job.metric);
      if (page.hasMore || dirty || pending || currentJob.interval_ms !== null) {
        const due = page.hasMore || pending ? nowMs : nowMs + Math.max(minIntervalMs, currentJob.interval_ms ?? 0);
        run("UPDATE jobs SET due=?,attempts=0,state='pending',code=NULL,history_requested=? WHERE account_id=? AND metric=?", due, page.hasMore || dirty && !pending || currentJob.interval_ms !== null ? 1 : 0, account.id, job.metric);
      } else run("DELETE FROM jobs WHERE account_id=? AND metric=?", account.id, job.metric);
      run("UPDATE accounts SET lease_id=NULL,lease_until=NULL WHERE id=?", account.id);
    });
  },
  failJob({ job, nowMs, dueAtMs, code, state }) {
    return tx(() => {
      guard(job, nowMs);
      run("UPDATE jobs SET due=?,attempts=attempts+?,state=?,code=? WHERE account_id=? AND metric=?", dueAtMs, code === "rate-limited" ? 0 : 1, state === "retry" ? "pending" : "blocked", code, job.account.id, job.metric);
      run("UPDATE accounts SET lease_id=NULL,lease_until=NULL,status=? WHERE id=?", state === "reauthorization-required" ? state : "active", job.account.id);
    });
  },
  disconnect({ id, generation }) {
    return tx(() => {
      const row = accountRow(id);
      if (!row || row.generation !== generation) fail("stale");
      run("UPDATE accounts SET status='revoked',credential=NULL,refresh_pending=0,verification_pending=0,lease_id=NULL,lease_until=NULL WHERE id=?", id);
      run("DELETE FROM jobs WHERE account_id=?", id);
      run("DELETE FROM object_notifications WHERE account_id=?", id);
    });
  },
  purgeAccount({ id, generation }) {
    return tx(() => {
      const row = accountRow(id);
      if (!row || row.generation !== generation) fail("stale");
      const stored = get("SELECT count(*) AS n,coalesce(sum(length(payload)),0) AS bytes FROM records WHERE account_id=?", id);
      const removedBytes = Number(stored.bytes), totalBytes = Number(get("SELECT value FROM metadata WHERE key='record-bytes'").value);
      if (removedBytes > totalBytes) fail("store");
      run("DELETE FROM records WHERE account_id=?", id);
      run("DELETE FROM checkpoints WHERE account_id=?", id);
      run("DELETE FROM jobs WHERE account_id=?", id);
      run("DELETE FROM object_notifications WHERE account_id=?", id);
      let oauthTransactions = 0;
      for (const flow of all("SELECT state,payload FROM oauth")) {
        const transaction = unseal(flow.payload, aad("oauth", flow.state));
        if (transaction.target.id === id) {
          run("DELETE FROM oauth WHERE state=?", flow.state);
          oauthTransactions++;
        }
      }
      run("UPDATE metadata SET value=? WHERE key='record-bytes'", String(totalBytes - removedBytes));
      const accountKey = aad("account", row.provider, id);
      run("DELETE FROM windows WHERE json_extract(key,'$[0]')=?", accountKey);
      run("DELETE FROM gates WHERE key=?", accountKey);
      run("DELETE FROM accounts WHERE id=?", id);
      return { records: Number(stored.n), oauthTransactions };
    });
  },
  read({ accountId, metric, after, limit }) {
    const records = [];
    let bytes = 0, cursor = after;
    for (const row of statement("SELECT * FROM records WHERE account_id=? AND metric=? AND seq>? ORDER BY seq LIMIT ?").iterate(accountId, metric, after, limit)) {
      const size = row.payload.byteLength;
      if (records.length && bytes + size > 4194304) break;
      records.push(unseal(row.payload, aad("record", accountId, metric, row.record_id)));
      bytes += size;
      cursor = row.seq;
    }
    return { records, after: cursor };
  },
  nextDue({ nowMs, providers }) {
    const row = get("SELECT min(max(jobs.due,coalesce(accounts.lease_until,0),coalesce(gates.until_ms,0))) AS due FROM jobs JOIN accounts ON accounts.id=jobs.account_id LEFT JOIN gates ON gates.key='app:'||accounts.provider WHERE jobs.state='pending' AND accounts.status='active' AND accounts.provider IN (SELECT value FROM json_each(?))", JSON.stringify(providers));
    return row?.due ?? null;
  },
  stats() {
    return { accounts: count("accounts"), jobs: count("jobs"), records: count("records"), events: count("events"), leases: Number(get("SELECT count(*) AS n FROM accounts WHERE lease_id IS NOT NULL").n) };
  },
  status({ accountId }) {
    return all("SELECT metric,state,due AS dueAtMs,attempts,code FROM jobs WHERE account_id=? ORDER BY metric LIMIT 128", accountId).map((row) => ({ ...row }));
  },
  close() {
    db.close();
    key.fill(0);
  }
};
try {
  db = new DatabaseSync(options.path, { enableForeignKeyConstraints: true, allowExtension: false });
  db.exec("PRAGMA busy_timeout=1000");
  tx(() => {
    const application = Number(get("PRAGMA application_id").application_id), version = Number(get("PRAGMA user_version").user_version);
    if (application !== 0 && application !== 1212367665 || ![0, 1, 2].includes(version)) fail("protocol");
    if (application === 0 && count("sqlite_master") !== 0) fail("protocol");
    db.exec(`
    CREATE TABLE IF NOT EXISTS metadata(key TEXT PRIMARY KEY,value);
    CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,provider TEXT NOT NULL,subject TEXT NOT NULL,generation TEXT NOT NULL,status TEXT NOT NULL,scopes TEXT NOT NULL,public TEXT NOT NULL,credential BLOB,refresh_pending INTEGER NOT NULL,verification_pending INTEGER NOT NULL,lease_id TEXT,lease_until INTEGER);
    CREATE INDEX IF NOT EXISTS accounts_subject ON accounts(provider,subject,status);
    CREATE INDEX IF NOT EXISTS accounts_provider_lease ON accounts(provider,lease_until);
    CREATE INDEX IF NOT EXISTS accounts_lease ON accounts(lease_until);
    CREATE INDEX IF NOT EXISTS account_subject ON accounts(provider,subject,status);
    CREATE INDEX IF NOT EXISTS account_leases ON accounts(provider,lease_until);
    CREATE TABLE IF NOT EXISTS jobs(account_id TEXT NOT NULL,metric TEXT NOT NULL,generation TEXT NOT NULL,due INTEGER NOT NULL,version INTEGER NOT NULL,attempts INTEGER NOT NULL,state TEXT NOT NULL,interval_ms INTEGER,code TEXT,PRIMARY KEY(account_id,metric));
    CREATE INDEX IF NOT EXISTS jobs_due ON jobs(state,due);
    CREATE TABLE IF NOT EXISTS object_notifications(account_id TEXT NOT NULL,metric TEXT NOT NULL,object_id TEXT NOT NULL,event_at INTEGER NOT NULL,deleted INTEGER NOT NULL,version TEXT NOT NULL,payload BLOB,PRIMARY KEY(account_id,metric,object_id));
    CREATE INDEX IF NOT EXISTS object_notifications_pending ON object_notifications(account_id,metric,event_at,object_id) WHERE payload IS NOT NULL;
    CREATE TABLE IF NOT EXISTS checkpoints(account_id TEXT NOT NULL,metric TEXT NOT NULL,last_success INTEGER NOT NULL,payload BLOB NOT NULL,PRIMARY KEY(account_id,metric));
    CREATE TABLE IF NOT EXISTS records(account_id TEXT NOT NULL,metric TEXT NOT NULL,record_id TEXT NOT NULL,seq INTEGER NOT NULL UNIQUE,payload BLOB NOT NULL,PRIMARY KEY(account_id,metric,record_id));
    CREATE INDEX IF NOT EXISTS records_read ON records(account_id,metric,seq);
    CREATE TABLE IF NOT EXISTS events(provider TEXT NOT NULL,event_id TEXT NOT NULL,expires INTEGER NOT NULL,PRIMARY KEY(provider,event_id));
    CREATE TABLE IF NOT EXISTS oauth(state TEXT PRIMARY KEY,provider TEXT NOT NULL,principal TEXT NOT NULL,expires INTEGER NOT NULL,payload BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS windows(key TEXT PRIMARY KEY,used INTEGER NOT NULL,expires INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS gates(key TEXT PRIMARY KEY,until_ms INTEGER NOT NULL);
    PRAGMA application_id=1212367665; PRAGMA user_version=2;`);
    if (!all("PRAGMA table_info(jobs)").some((column) => column.name === "history_requested")) db.exec("ALTER TABLE jobs ADD COLUMN history_requested INTEGER NOT NULL DEFAULT 1");
    const check = get("SELECT value FROM metadata WHERE key='key-check'");
    if (check) {
      if (unseal(check.value, "key-check") !== "health-codec-cloud-v1") fail("store");
    } else {
      run("INSERT INTO metadata(key,value) VALUES('key-check',?)", seal("health-codec-cloud-v1", "key-check"));
      run("INSERT INTO metadata(key,value) VALUES('sequence','0')");
    }
    run("INSERT OR IGNORE INTO metadata(key,value) VALUES('job-sequence','0')");
    run("INSERT OR IGNORE INTO metadata(key,value) VALUES('record-bytes','0')");
  });
  for (let attempt = 0; ; attempt++) {
    try {
      db.exec("PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL");
      break;
    } catch (error) {
      if (error.errcode !== 5 || attempt >= 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  parentPort.postMessage({ type: "ready" });
} catch {
  try {
    db?.close();
  } catch {
  }
  key.fill(0);
  parentPort.postMessage({ type: "failed" });
  parentPort.close();
}
parentPort.on("message", (message) => {
  try {
    if (!Object.hasOwn(operations, message.operation)) fail("invalid-input");
    const value = operations[message.operation](message.input);
    parentPort.postMessage({ id: message.id, ok: true, value });
    if (message.operation === "close") parentPort.close();
  } catch (error) {
    parentPort.postMessage({ id: message.id, ok: false, code: error instanceof CloudError ? error.code : "store" });
  }
});
