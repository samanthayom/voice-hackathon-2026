// One call per suspect: a signed session cookie listing the suspects already called.
// No database; a refresh or new tab keeps the cookie, closing the browser clears it.

export const COOKIE = "ddm_calls";

const enc = new TextEncoder();

async function sign(value: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(value)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const attrs = (secure: boolean) => `Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;

/** Called suspect ids from the Cookie header; [] when missing or the signature doesn't match. */
export async function readCalls(cookieHeader: string | null, secret: string): Promise<string[]> {
  const raw = cookieHeader
    ?.split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const dot = raw?.lastIndexOf(".") ?? -1;
  if (!raw || dot < 0) return [];
  const value = raw.slice(0, dot);
  if ((await sign(value, secret)) !== raw.slice(dot + 1)) return [];
  try {
    return decodeURIComponent(value).split(",").filter(Boolean);
  } catch {
    return [];
  }
}

/** Set-Cookie value recording these suspect ids as called. */
export async function callsCookie(ids: string[], secret: string, secure: boolean): Promise<string> {
  const value = encodeURIComponent(ids.join(","));
  return `${COOKIE}=${value}.${await sign(value, secret)}; ${attrs(secure)}`;
}

export const clearCookie = (secure: boolean) => `${COOKIE}=; ${attrs(secure)}; Max-Age=0`;
