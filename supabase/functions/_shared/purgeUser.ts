// Erases what a user published before their auth account is deleted
// (right to erasure): their listings (dependent rows cascade, payment
// records keep a null listing id) and every file under their folder in the
// public buckets. Without this, photos stayed reachable by URL and listings
// stayed public with the seller's name and no owner left to remove them.

const BUCKETS = ["listing-photos", "avatars"];

function h(key: string, extra: Record<string, string> = {}) {
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra };
}

async function listFiles(url: string, key: string, bucket: string, prefix: string, depth = 0): Promise<string[]> {
  const out: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const res = await fetch(`${url}/storage/v1/object/list/${bucket}`, {
      method: "POST",
      headers: h(key, { "Content-Type": "application/json" }),
      body: JSON.stringify({ prefix, limit: 1000, offset }),
    });
    if (!res.ok) throw new Error(`list ${bucket} ${res.status}`);
    const items: { name: string; id: string | null }[] = await res.json();
    for (const item of items) {
      const path = `${prefix}${item.name}`;
      // folders come back with a null id
      if (item.id === null) { if (depth < 3) out.push(...await listFiles(url, key, bucket, `${path}/`, depth + 1)); }
      else out.push(path);
    }
    if (items.length < 1000) return out;
  }
}

export async function purgeUserContent(url: string, key: string, userId: string): Promise<void> {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) throw new Error("bad user id");
  const del = await fetch(`${url}/rest/v1/listings?seller_id=eq.${userId}`, {
    method: "DELETE",
    headers: h(key, { Prefer: "return=minimal" }),
  });
  if (!del.ok) throw new Error(`listings ${del.status}`);
  for (const bucket of BUCKETS) {
    const files = await listFiles(url, key, bucket, `${userId}/`);
    for (let i = 0; i < files.length; i += 500) {
      const res = await fetch(`${url}/storage/v1/object/${bucket}`, {
        method: "DELETE",
        headers: h(key, { "Content-Type": "application/json" }),
        body: JSON.stringify({ prefixes: files.slice(i, i + 500) }),
      });
      if (!res.ok) throw new Error(`remove ${bucket} ${res.status}`);
    }
  }
}

// Admin = the database says so for THIS session. is_admin() requires the
// session to have passed the authenticator-app step (aal2), so asking it with
// the caller's own token applies the same rule as every admin RPC.
export async function callerIsAdmin(url: string, key: string, bearer: string): Promise<{ ok: boolean; id?: string }> {
  if (!bearer) return { ok: false };
  const userRes = await fetch(`${url}/auth/v1/user`, { headers: { Authorization: `Bearer ${bearer}`, apikey: key } });
  if (!userRes.ok) return { ok: false };
  const user = await userRes.json();
  if (!user?.id) return { ok: false };
  const res = await fetch(`${url}/rest/v1/rpc/is_admin`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
    body: "{}",
  });
  return { ok: res.ok && (await res.json()) === true, id: user.id };
}
