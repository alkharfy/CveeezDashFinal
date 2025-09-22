import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs'; // نحتاجه عند الرفع على Cloudinary

// === بيئة التشغيل المطلوبة (.env.local) ===
// AIRTABLE_TOKEN=pat_xxx
// AIRTABLE_BASE_ID=appXXXXXXXXXXXXXX
// AIRTABLE_TABLE=cveeezDash_new
// CLOUDINARY_CLOUD_NAME=djuqijhk5
// CLOUDINARY_UPLOAD_PRESET=tasks_unsigned  // unsigned preset

const AIRTABLE_TOKEN = process.env.AIRTABLE_TOKEN!;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID!;
const AIRTABLE_TABLE = process.env.AIRTABLE_TABLE || 'cveeezDash_new';

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME!;
const CLOUDINARY_UPLOAD_PRESET = process.env.CLOUDINARY_UPLOAD_PRESET || 'tasks_unsigned';

type AnyObj = Record<string, any>;
type CloudinaryResp = {
  secure_url: string;
  original_filename?: string;
  format?: string;
  resource_type?: string;
};

async function uploadToCloudinary(file: File, folder = 'tasks'): Promise<CloudinaryResp> {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  fd.append('folder', folder);

  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;
  const res = await fetch(url, { method: 'POST', body: fd });
  let data: any = null;
  try {
    data = await res.json();
  } catch {
    throw new Error('Cloudinary: non-JSON response');
  }
  if (!res.ok) {
    throw new Error(data?.error?.message || 'Cloudinary upload failed');
  }
  return data as CloudinaryResp;
}

function flattenServices(services: AnyObj[] | undefined, max = 5) {
  const out: AnyObj = {};
  for (let i = 0; i < max; i++) {
    const s = services?.[i];
    out[`service${i + 1}_type`] = s?.type || '';
    out[`service${i + 1}_language`] = s?.language || '';
    out[`service${i + 1}_delivery`] = s?.delivery || '';
    out[`service${i + 1}_notes`] = s?.notes || '';
  }
  return out;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    // payload = JSON يحوي باقي الحقول
    const payloadRaw = formData.get('payload');
    if (!payloadRaw || typeof payloadRaw !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing payload' }, { status: 400 });
    }
    const payload = JSON.parse(payloadRaw) as AnyObj;

    // جهّز تجمع المرفقات
    const FILE_KEYS = ['cvOld', 'certificates', 'images', 'payment1', 'payment2'] as const;
    const perFieldAttachments: Record<string, Array<{ url: string; filename?: string }>> = {};
    const allAttachments: Array<{ url: string; filename?: string }> = [];

    for (const key of FILE_KEYS) {
      const files = formData.getAll(key) as File[];
      if (!files || files.length === 0) continue;
      perFieldAttachments[key] = [];
      for (const f of files) {
        const up = await uploadToCloudinary(f, `tasks/${payload?.fullName || 'client'}`);
        const att = { url: up.secure_url, filename: f.name };
        perFieldAttachments[key].push(att);
        allAttachments.push(att);
      }
    }

    // أول خدمة (للتوافق مع الحقول الأساسية القديمة)
    const firstService = Array.isArray(payload.services) && payload.services.length
      ? payload.services[0]
      : undefined;

    const remaining =
      (Number(payload.totalAmount || 0) || 0) - (Number(payload.paidAmount || 0) || 0);

    // حقول الخدمات المسطحة service1_..N
    const flat = flattenServices(payload.services, 5);

    // ملاحظات/قوائم كنصوص JSON
    const skillsListJson = JSON.stringify(payload.skillsList || []);
    const experienceListJson = JSON.stringify(payload.experienceList || []);

    // جهّز حقول Airtable
    const fields: AnyObj = {
      clientName: payload.fullName || '',
      phone: payload.phone || '',
      // حقول قديمة للعرض السريع
      service: firstService?.type || '',
      language: firstService?.language || '',
      deliveryDuration: firstService?.delivery || '',
      paymentMethod: payload.paymentMethod || 'instapay',
      status: payload.status || 'جديدة',

      // الأساسية الجديدة
      whatsapp: payload.whatsapp || '',
      email: payload.email || '',
      address: payload.address || '',
      jobTitle: payload.jobTitle || '',
      taskDate: payload.taskDate || '',

      totalAmount: Number(payload.totalAmount || 0),
      paidAmount: Number(payload.paidAmount || 0),
      remaining: Number(remaining || 0),
      currency: payload.currency || 'EGP',

      assignDesigner: payload.assignDesigner || '',
      assignModerator: payload.assignModerator || '',

      skillsText: payload.skillsText || '',
      skillsListJson,
      experienceText: payload.experienceText || '',
      experienceListJson,

      notes: payload.notes || '',

      // المرفقات
      attachmentUrls: allAttachments.length ? allAttachments : undefined,
      cvOld: perFieldAttachments['cvOld'],
      certificates: perFieldAttachments['certificates'],
      images: perFieldAttachments['images'],
      payment1: perFieldAttachments['payment1'],
      payment2: perFieldAttachments['payment2'],

      // الخدمات المسطحة
      ...flat,
    };

    // نظّف الحقول الفارغة (Airtable بيرفض [] فارغة/undefined لبعض الأنواع)
    Object.keys(fields).forEach((k) => {
      const v = (fields as AnyObj)[k];
      if (
        v === undefined ||
        v === null ||
        (typeof v === 'string' && v.trim() === '') ||
        (Array.isArray(v) && v.length === 0)
      ) {
        delete (fields as AnyObj)[k];
      }
    });

    // إنشاء السجل في Airtable
    const atUrl = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(
      AIRTABLE_TABLE
    )}`;
    const atRes = await fetch(atUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${AIRTABLE_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        records: [{ fields }],
        typecast: true, // لو قيمة select جديدة، يضيفها تلقائيًا
      }),
    });

    let atData: any = null;
    try {
      atData = await atRes.json();
    } catch {
      return NextResponse.json(
        { ok: false, error: 'Airtable: non-JSON response' },
        { status: 502 }
      );
    }

    if (!atRes.ok) {
      const errMsg =
        atData?.error?.message || atData?.error?.type || 'Failed to create airtable record';
      return NextResponse.json({ ok: false, error: errMsg, details: atData }, { status: 502 });
    }

    const rec = atData.records?.[0];
    return NextResponse.json({ ok: true, airtableId: rec?.id, fields: rec?.fields });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unexpected error' },
      { status: 500 }
    );
  }
}