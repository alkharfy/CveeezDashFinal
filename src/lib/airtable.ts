// src/lib/airtable.ts
const { AIRTABLE_TOKEN, AIRTABLE_BASE_ID, AIRTABLE_TABLE } = process.env;

if (!AIRTABLE_TOKEN || !AIRTABLE_BASE_ID || !AIRTABLE_TABLE) {
  throw new Error('Missing Airtable env vars');
}

const AT_BASE = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE}`;

export async function createAirtableRecord(fields: Record<string, any>) {
  const res = await fetch(`${AT_BASE}?typecast=true`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${AIRTABLE_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ records: [{ fields }] }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error?.message || 'Airtable error');
  return data?.records?.[0];
}

export function asAttachmentArray(items: { url: string; filename?: string }[]) {
  return items.map((a) => ({ url: a.url, filename: a.filename }));
}
