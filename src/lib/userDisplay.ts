export function getFirstName(
  profile?: { name?: string | null; username?: string | null } | null,
  email?: string | null,
  fallback = "Student"
): string {
  const raw = (profile?.name || profile?.username || email?.split("@")[0] || fallback).trim();
  if (!raw) return fallback;
  return raw.split(/\s+/)[0];
}
