// src/app/api/create-task/route.ts
import { NextRequest, NextResponse } from 'next/server';
export const runtime = 'nodejs';

const cfg = {
  AIRTABLE_TOKEN: process.env.AIRTABLE_TOKEN,
  AIRTABLE_BASE_ID: process.env.AIRTABLE_BASE_ID,
  AIRTABLE_TABLE: process.env.AIRTABLE_TABLE || 'cveeezDash_new',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_UPLOAD_PRESET: process.env.CLOUDINARY_UPLOAD_PRESET || 'tasks_unsigned',
};

function ensureEnv() {
  const missing: string[] = [];
  for (const [k, v] of Object.entries(cfg)) if (!v) missing.push(k);
  if (missing.length) {
    throw new Error(`Missing env vars: ${missing.join(', ')}`);
  }
}

export async function POST(req: NextRequest) {
  try {
    ensureEnv();
    const formData = await req.formData();

    // ... more code ...

  } catch (err: any) {
    // Better error details for 401 from Airtable or Cloudinary
    const msg = String(err?.message || '');
    if (/cloudinary/i.test(msg) || /upload/i.test(msg)) {
      return NextResponse.json({ ok: false, error: `Cloudinary: ${msg}` }, { status: 502 });
    }
    if (/airtable/i.test(msg) || /AUTHENTICATION_REQUIRED/i.test(msg) || /401/.test(msg)) {
      return NextResponse.json({ ok: false, error: `Airtable: ${msg}` }, { status: 401 });
    }
    return NextResponse.json({ ok: false, error: msg || 'Unexpected error' }, { status: 500 });
  }
}
