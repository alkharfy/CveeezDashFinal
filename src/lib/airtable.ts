const { AIRTABLE_TOKEN, AIRTABLE_BASE_ID, AIRTABLE_TABLE_ID } = process.env;

const AT_BASE = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_ID}`;

type Attachment = { url: string; filename?: string };

export async function createAirtableRecord(fields: Record<string, any>) {
  const res = await fetch(`${AT_BASE}?typecast=true`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${AIRTABLE_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      records: [{ fields }],
    }),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Airtable error');
  }
  return data;
}

export function asAttachmentArray(items: Attachment[]) {
  return items.map(a => ({ url: a.url, filename: a.filename }));
}
