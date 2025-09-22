// src/app/api/create-task/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { uploadBuffer } from '@/lib/cloudinary';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function ensureEnv() {
  const miss: string[] = [];
  if (!process.env.AIRTABLE_TOKEN) miss.push('AIRTABLE_TOKEN');
  if (!process.env.AIRTABLE_BASE_ID) miss.push('AIRTABLE_BASE_ID');
  if (!process.env.AIRTABLE_TABLE) miss.push('AIRTABLE_TABLE');
  if (!process.env.CLOUDINARY_CLOUD_NAME) miss.push('CLOUDINARY_CLOUD_NAME');
  if (!process.env.CLOUDINARY_API_KEY) miss.push('CLOUDINARY_API_KEY');
  if (!process.env.CLOUDINARY_API_SECRET) miss.push('CLOUDINARY_API_SECRET');
  if (miss.length) throw new Error(`Missing env vars: ${miss.join(', ')}`);
}

async function handleFileUploads(form: FormData, taskId: string) {
  const fileFields = ['cvOld', 'certificates', 'images', 'payment1', 'payment2'];
  const uploadPromises: Promise<{ field: string; result: { url: string; filename: string } }>[] = [];
  const uploadedFiles: Record<string, { url: string; filename: string }[]> = {};

  for (const field of fileFields) {
    const files = form.getAll(field) as File[];
    for (const file of files) {
      if (file.size > 0) {
        const promise = file.arrayBuffer()
          .then(buffer => uploadBuffer(Buffer.from(buffer), file.name, `tasks/${taskId}/${field}`))
          .then(result => ({ field, result }));
        uploadPromises.push(promise);
      }
    }
  }

  const results = await Promise.all(uploadPromises);

  for (const { field, result } of results) {
    if (!uploadedFiles[field]) {
      uploadedFiles[field] = [];
    }
    uploadedFiles[field].push(result);
  }

  return uploadedFiles;
}


export async function GET() {
  // علشان تختبر من المتصفح /api/create-task
  return NextResponse.json({ ok: true, endpoint: '/api/create-task' });
}

export async function POST(req: NextRequest) {
  try {
    ensureEnv();

    const form = await req.formData();
    const taskId = `task_${Date.now()}`; // معرف فريد للمهمة

    // مثال: اقرأ شوية حقول للتجربة
    const clientName = String(form.get('fullName') || '');
    const phone = String(form.get('phone') || '');

    // رفع الملفات إلى Cloudinary
    const uploadedFiles = await handleFileUploads(form, taskId);

    // TODO: هنا حط كود إنشاء السجل في Airtable
    // وفي النهاية لازم ترجع JSON

    return NextResponse.json({
      ok: true,
      received: { clientName, phone },
      uploadedFiles
    });
  } catch (err: any) {
    console.error('API /create-task error:', err);
    const msg = String(err?.message || 'Internal error');
    return NextResponse.json({ ok: false, error: msg }, { status: 500 });
  }
}
