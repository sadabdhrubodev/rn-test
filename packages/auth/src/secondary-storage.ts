// In-memory secondary storage for better-auth.
//
// With `secondaryStorage` set, better-auth skips the verification table
// entirely (no email/OTP flows in this app). Sessions still persist in
// Postgres (`session.storeSessionInDatabase: true`) — this map is a
// write-through cache only, repopulated from PG on miss.
//
// TTL is capped at 1 hour so lifetime sessions don't pin memory forever.
// Swap with Redis (@repo/redis style) when going multi-instance.

const TTL_CAP_SECONDS = 3600; // 1 hour

type Entry = { value: string; expiresAt: number };

const store = new Map<string, Entry>();

export const secondaryStorage = {
  get: async (key: string): Promise<string | null> => {
    const entry = store.get(key);
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) {
      store.delete(key);
      return null;
    }
    return entry.value;
  },
  set: async (key: string, value: string, ttl?: number): Promise<void> => {
    const cappedTtl = ttl ? Math.min(ttl, TTL_CAP_SECONDS) : TTL_CAP_SECONDS;
    store.set(key, { value, expiresAt: Date.now() + cappedTtl * 1000 });
  },
  delete: async (key: string): Promise<void> => {
    store.delete(key);
  },
  getAndDelete: async (key: string): Promise<string | null> => {
    const entry = store.get(key);
    store.delete(key);
    if (!entry || entry.expiresAt < Date.now()) return null;
    return entry.value;
  },
  increment: async (key: string, by = 1): Promise<number> => {
    const entry = store.get(key);
    const current = entry && entry.expiresAt >= Date.now() ? Number(entry.value) || 0 : 0;
    const next = current + by;
    const expiresAt =
      entry && entry.expiresAt >= Date.now()
        ? entry.expiresAt
        : Date.now() + TTL_CAP_SECONDS * 1000;
    store.set(key, { value: String(next), expiresAt });
    return next;
  },
};
