// src/lib/readJson.ts
export async function readJson(res: Response) {
  const ct = res.headers.get('content-type') || '';
  if (!ct.includes('application/json')) {
    const txt = await res.text(); // HTML أو فاضي
    throw new Error(txt || `Non-JSON response (${res.status})`);
  }
  try {
    return await res.json();
  } catch {
    const txt = await res.text();
    throw new Error(txt || `Invalid JSON (${res.status})`);
  }
}
