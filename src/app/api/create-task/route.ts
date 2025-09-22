// src/app/api/create-task/route.ts
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function ensureEnv() {
  const miss: string[] = [];
  if (!process.env.AIRTABLE_TOKEN) miss.push('AIRTABLE_TOKEN');
  if (!process.env.AIRTABLE_BASE_ID) miss.push('AIRTABLE_BASE_ID');
  if (!process.env.AIRTABLE_TABLE) miss.push('AIRTABLE_TABLE');
  if (!process.env.CLOUDINARY_CLOUD_NAME) miss.push('CLOUDINARY_CLOUD_NAME');
  if (!process.env.CLOUDINARY_UPLOAD_PRESET) miss.push('CLOUDINARY_UPLOAD_PRESET');
  if (miss.length) throw new Error(`Missing env vars: ${miss.join(', ')}`);
}

export async function GET() {
  // علشان تختبر من المتصفح /api/create-task
  return NextResponse.json({ ok: true, endpoint: '/api/create-task' });
}

export async function POST(req: NextRequest) {
  try {
    ensureEnv();

    const form = await req.formData();

    // مثال: اقرأ شوية حقول للتجربة
    const clientName = String(form.get('fullName') || '');
    const phone = String(form.get('phone') || '');
    const filesSummary: Record<string, number> = {};
    for (const key of ['cvOld','certificates','images','payment1','payment2']) {
      filesSummary[key] = form.getAll(key).length;
    }

    // TODO: هنا حط كود الرفع Cloudinary وإنشاء السجل في Airtable
    // وفي النهاية لازم ترجع JSON

    return NextResponse.json({
      ok: true,
      received: { clientName, phone, filesSummary },
    });
  } catch (err: any) {
    console.error('API /create-task error:', err);
    const msg = String(err?.message || 'Internal error');
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
