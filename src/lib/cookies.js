/**
 * Read a non-HttpOnly cookie value by name from document.cookie.
 * Used to read the `csrfToken` cookie (path=/, httpOnly=false) for X-CSRF-Token.
 */
export function getCookie(name) {
  if (typeof document === "undefined" || !document.cookie) {
    return null;
  }

  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie.split("; ");
  for (const part of parts) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return null;
}
