// Caches the authenticated user in localStorage to avoid repeated Supabase auth requests.

const CACHE_KEY = "auth_user";
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

interface CachedUser {
  email: string;
  id: string;
  cachedAt: number;
}

export function getCachedUser(): CachedUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed: CachedUser = JSON.parse(raw);
    if (Date.now() - parsed.cachedAt > CACHE_TTL_MS) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setCachedUser(user: { email?: string | null; id: string }) {
  if (typeof window === "undefined") return;
  const entry: CachedUser = {
    email: user.email ?? "",
    id: user.id,
    cachedAt: Date.now(),
  };
  localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
}

export function clearCachedUser() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(CACHE_KEY);
}
