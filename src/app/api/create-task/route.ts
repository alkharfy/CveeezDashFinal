
// /home/user/studio/src/app/api/create-task/route.ts
import { NextResponse } from 'next/server';

/** ========= Env ========= */
const AIRTABLE_TOKEN = process.env.AIRTABLE_TOKEN!;
const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID!;
const AIRTABLE_TABLE_ID = process.env.AIRTABLE_TABLE_ID!;
const AIRTABLE_EXPERIENCES_TABLE_ID = process.env.AIRTABLE_EXPERIENCES_TABLE_ID!;
const AIRTABLE_ATTACHMENTS_FIELD =
  process.env.AIRTABLE_ATTACHMENTS_FIELD || 'attachmentUrls';
const AIRTABLE_EXPERIENCES_LINK_FIELD = process.env.AIRTABLE_EXPERIENCES_LINK_FIELD!

const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME!;
const CLOUDINARY_UPLOAD_PRESET =
  process.env.CLOUDINARY_UPLOAD_PRESET ||
  process.env.CLOUDINARY_UNSIGNED_PRESET ||
  '';

/** ========= Helpers ========= */
function assertEnv() {
  const miss: string[] = [];
  if (!AIRTABLE_TOKEN) miss.push('AIRTABLE_TOKEN');
  if (!AIRTABLE_BASE_ID) miss.push('AIRTABLE_BASE_ID');
  if (!AIRTABLE_TABLE_ID) miss.push('AIRTABLE_TABLE_ID');
  if (!AIRTABLE_EXPERIENCES_TABLE_ID) miss.push('AIRTABLE_EXPERIENCES_TABLE_ID');
  if (!AIRTABLE_EXPERIENCES_LINK_FIELD) miss.push('AIRTABLE_EXPERIENCES_LINK_FIELD');
  if (!CLOUDINARY_CLOUD_NAME) miss.push('CLOUDINARY_CLOUD_NAME');
  if (!CLOUDINARY_UPLOAD_PRESET) miss.push('CLOUDINARY_UPLOAD_PRESET');
  if (miss.length) {
    throw new Error('Missing env vars: ' + miss.join(', '));
  }
}

const pickNonEmpty = (obj: Record<string, any>) =>
  Object.fromEntries(
    Object.entries(obj).filter(
      ([, v]) =>
        v !== undefined &&
        v !== null &&
        !(typeof v === 'string' && v.trim() === '')
    )
  );

/** Cloudinary single upload */
async function uploadToCloudinary(file: File, folder?: string) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  if (folder) fd.append('folder', folder);

  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`;
  const res = await fetch(url, { method: 'POST', body: fd });
  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`Cloudinary upload error ${res.status}: ${t}`);
  }
  return (await res.json()) as {
    secure_url?: string;
    url?: string;
    original_filename?: string;
    public_id?: string;
    resource_type?: string;
    bytes?: number;
  };
}

/** Upload multiple (supports array of File | Blob | string, but only File is uploaded) */
async function uploadGroup(entries: any[], folder: string) {
  const files = entries.filter((x): x is File => x instanceof File);
  const out = [];
  for (const f of files) {
    const up = await uploadToCloudinary(f, folder);
    out.push(up);
  }
  return out;
}

const ARABIC_MONTHS: Record<string, number> = {
  'يناير': 1, 'فبراير': 2, 'مارس': 3, 'إبريل': 4, 'مايو': 5, 'يونيو': 6, 
  'يوليو': 7, 'أغسطس': 8, 'سبتمبر': 9, 'أكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12
};

function buildDate(monthStr?: string, yearStr?: string): string | undefined {
    if (!monthStr || !yearStr) return undefined;
    const month = ARABIC_MONTHS[monthStr];
    const year = parseInt(yearStr, 10);
    if (!month || isNaN(year) || year < 1900 || year > 2100) return undefined;
    // Return in YYYY-MM-DD format
    return `${year}-${String(month).padStart(2, '0')}-01`;
}


/** ========= Main Handler ========= */

export async function POST(req: Request) {
  let airtableTaskId: string | null = null;
  try {
    assertEnv();

    const ct = req.headers.get('content-type') || '';
    let formData: FormData | null = null;
    let payload: any = {};

    if (ct.includes('multipart/form-data')) {
      formData = await req.formData();
    } else {
      // JSON fallback (useful for testing)
      payload = await req.json().catch(() => ({}));
    }

    const get = (k: string) => {
      if (!formData) return String(payload?.[k] ?? '').trim();
      return String(formData.get(k) ?? '').trim();
    };
    const getAll = (k: string) => (formData ? formData.getAll(k) : ([] as any[]));
    const getJSON = (k: string) => {
      try {
        const raw = get(k);
        if (!raw) return undefined;
        return JSON.parse(raw);
      } catch {
        return undefined;
      }
    };

    /** ====== Base textual fields ====== */
    const fieldsRaw: Record<string, any> = {
      // name: prefer clientName, fallback to fullName
      clientName: get('fullName'),

      phone: get('phone'),
      whatsapp: get('whatsapp'),
      email: get('email'),
      address: get('address'),
      jobTitle: get('jobTitle'),

      notes: get('notes'),
      education: get('education'),
      skillsText: get('skillsText'),
      
      paymentMethod: get('paymentMethod'),
      currency: get('currency') || 'EGP',
      status: 'new',

      taskDate: get('taskDate'),
      assignDesigner: get('assignDesigner'),
      assignModerator: get('assignModerator'),

      totalAmount:
        get('totalAmount') !== '' ? Number(get('totalAmount')) : undefined,
      paidAmount:
        get('paidAmount') !== '' ? Number(get('paidAmount')) : undefined,
    };

    /** ====== Handle Multiple Services (up to 5) ====== */
    const services = getJSON('services'); // Expects an array like [{type, language, delivery, notes}, ...]
    if (Array.isArray(services)) {
      services.slice(0, 5).forEach((service, index) => {
        const i = index + 1;
        fieldsRaw[`service${i}_type`] = service.type;
        fieldsRaw[`service${i}_language`] = service.language;
        fieldsRaw[`service${i}_delivery`] = service.delivery;
        if (service.notes) {
          fieldsRaw[`service${i}_notes`] = service.notes;
        }
      });
    }

    /** ====== Upload attachments (if multipart) ====== */
    let attachmentUrls: { url: string }[] = [];
    if (formData) {
      const cvUploads = await uploadGroup(getAll('cvOld'), 'tasks/cv');
      const certUploads = await uploadGroup(
        getAll('certificates'),
        'tasks/certificates'
      );
      const imgUploads = await uploadGroup(getAll('images'), 'tasks/images');
      const pay1Uploads = await uploadGroup(
        getAll('payment1'),
        'tasks/payments'
      );
      const pay2Uploads = await uploadGroup(
        getAll('payment2'),
        'tasks/payments'
      );

      const all = [
        ...cvUploads,
        ...certUploads,
        ...imgUploads,
        ...pay1Uploads,
        ...pay2Uploads,
      ];
      attachmentUrls = all
        .map((u) => u.secure_url || u.url)
        .filter(Boolean)
        .map((url) => ({ url: String(url) }));
    } else if (Array.isArray(payload?.attachments)) {
      attachmentUrls = payload.attachments
        .filter((x: any) => typeof x === 'string' && x)
        .map((url: string) => ({ url }));
    }

    /** ====== 1. Send Main Task to Airtable ====== */
    const taskFields: Record<string, unknown> = {
      ...pickNonEmpty(fieldsRaw),
      ...(attachmentUrls.length
        ? { [AIRTABLE_ATTACHMENTS_FIELD]: attachmentUrls }
        : {}),
    };

    const airtableTaskURL = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(
      AIRTABLE_TABLE_ID
    )}`;

    const res = await fetch(airtableTaskURL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${AIRTABLE_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fields: taskFields, typecast: true }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.id) {
      throw new Error(
        `Airtable error ${res.status}: ${
          typeof data === 'object' ? JSON.stringify(data) : String(data)
        }`
      );
    }
    airtableTaskId = data.id;

    /** ====== 2. Handle & Send Experiences to Airtable ====== */
    let experiencesSaved = 0;
    const experiences = getJSON('experiences');
    if (airtableTaskId && Array.isArray(experiences) && experiences.length > 0) {
        const experienceRecords = experiences
            .map((exp: any) => ({
                fields: pickNonEmpty({
                    [AIRTABLE_EXPERIENCES_LINK_FIELD]: [airtableTaskId],
                    CompanyName: exp.companyName,
                    JobTitle: exp.jobTitle,
                    StartDate: buildDate(exp.startMonth, exp.startYear),
                    EndDate: exp.isCurrent ? undefined : buildDate(exp.endMonth, exp.endYear),
                    IsCurrent: !!exp.isCurrent,
                    Notes: exp.notes,
                }),
            }))
            .filter(rec =>
                rec.fields.CompanyName &&
                rec.fields.JobTitle &&
                rec.fields.StartDate 
            );

      if (experienceRecords.length > 0) {
        const airtableExpURL = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${encodeURIComponent(
          AIRTABLE_EXPERIENCES_TABLE_ID
        )}`;
        
        for (let i = 0; i < experienceRecords.length; i += 10) {
            const batch = experienceRecords.slice(i, i + 10);
            const expRes = await fetch(airtableExpURL, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${AIRTABLE_TOKEN}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ records: batch, typecast: true }),
            });

            const expData = await expRes.json().catch(() => ({}));
            if (expRes.ok && Array.isArray(expData.records)) {
              experiencesSaved += expData.records.length;
            } else {
              console.error('Failed to save some experiences:', expData);
            }
        }
      }
    }

    return NextResponse.json({
      ok: true,
      airtableId: airtableTaskId,
      attachments: attachmentUrls.length,
      experiencesSaved: experiencesSaved,
      sentFields: Object.keys(taskFields),
    });

  } catch (err: any) {
    console.error('API /api/create-task error:', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Unknown error', airtableId: airtableTaskId },
      { status: 500 }
    );
  }
}

    