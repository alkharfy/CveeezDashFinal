import { NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';

const AT_BASE  = process.env.AIRTABLE_BASE_ID!;
const AT_TABLE = process.env.AIRTABLE_TABLE_ID!;     // جدول الـ tasks
const AT_TOKEN = process.env.AIRTABLE_TOKEN!;        // PAT

cloudinary.config({ cloudinary_url: process.env.CLOUDINARY_URL });

type Uploaded = { url: string; filename: string };

async function uploadOne(file: File, folder: string): Promise<Uploaded> {
  const buf = Buffer.from(await file.arrayBuffer());
  const res = await new Promise<any>((resolve, reject) => {
    const s = cloudinary.uploader.upload_stream(
      { resource_type: 'auto', folder },
      (err, r) => (err ? reject(err) : resolve(r))
    );
    s.end(buf);
  });
  return { url: res.secure_url, filename: file.name };
}

async function uploadGroup(fd: FormData, key: string, folder: string): Promise<Uploaded[]> {
  const files = fd.getAll(key) as File[];
  const out: Uploaded[] = [];
  for (const f of files) {
    if (f && typeof f.arrayBuffer === 'function') {
      out.push(await uploadOne(f, folder));
    }
  }
  return out;
}

export async function POST(req: Request) {
  try {
    if (!process.env.CLOUDINARY_URL) {
      return NextResponse.json({ ok: false, error: 'Missing Cloudinary env vars.' }, { status: 400 });
    }
    if (!AT_BASE || !AT_TABLE || !AT_TOKEN) {
      return NextResponse.json({ ok: false, error: 'Missing Airtable env vars.' }, { status: 400 });
    }

    const fd = await req.formData();

    // حقول نصية مباشرة من الفورم الحالي
    const clientName       = (fd.get('clientName') ?? '') as string;
    const phone            = (fd.get('phone') ?? '') as string;
    const serviceCsv       = (fd.get('service') ?? '') as string;
    const languageCsv      = (fd.get('language') ?? '') as string;
    const deliveryCsv      = (fd.get('deliveryDuration') ?? '') as string;
    const paymentMethod    = (fd.get('paymentMethod') ?? '') as string;
    const notesJson        = (fd.get('notes') ?? '') as string;

    // ممكن تضيف دول من الصفحة (اختياري، شوف التعديل تحت)
    const whatsapp         = (fd.get('whatsapp') ?? '') as string;
    const email            = (fd.get('email') ?? '') as string;
    const address          = (fd.get('address') ?? '') as string;
    const jobTitle         = (fd.get('jobTitle') ?? '') as string;
    const taskDate         = (fd.get('taskDate') ?? '') as string;
    const totalAmount      = (fd.get('totalAmount') ?? '') as string;
    const paidAmount       = (fd.get('paidAmount') ?? '') as string;
    const remaining        = (fd.get('remaining') ?? '') as string;

    // ارفع كل مجموعات الملفات
    const [cvOld, certificates, images, payment1, payment2] = await Promise.all([
      uploadGroup(fd, 'cvOld',        'tasks/cvOld'),
      uploadGroup(fd, 'certificates', 'tasks/certificates'),
      uploadGroup(fd, 'images',       'tasks/images'),
      uploadGroup(fd, 'payment1',     'tasks/payment1'),
      uploadGroup(fd, 'payment2',     'tasks/payment2'),
    ]);

    // حقل الـ Attachment في Airtable يقبل {url, filename}
    const attachments = [...cvOld, ...certificates, ...images, ...payment1, ...payment2]
      .map((a) => ({ url: a.url, filename: a.filename }));

    // الحقول اللي عندك Single Select: ناخد أول قيمة من الـCSV
    const first = (s: string) => s.split(',').map(v => v.trim()).filter(Boolean)[0];

    // لو notes جاي JSON من الصفحة ندمجه مع تفاصيل إضافية عشان ولا حاجة تضيع
    let notesMerged = '';
    try {
      const n = notesJson ? JSON.parse(notesJson) : {};
      const lines = [
        `General: ${n.general ?? '-'}`,
        `Education: ${n.education ?? '-'}`,
        `Skills: ${n.skills ?? '-'}`,
        `Experience: ${n.experience ?? '-'}`,
        `JobTitle: ${jobTitle || '-'}`,
        `WhatsApp: ${whatsapp || '-'}`,
        `Email: ${email || '-'}`,
        `Address: ${address || '-'}`,
        `TaskDate: ${taskDate || '-'}`,
        `Finance: total=${totalAmount || '-'} paid=${paidAmount || '-'} remaining=${remaining || '-'}`,
      ];
      notesMerged = lines.join('\n');
    } catch {
      notesMerged = String(notesJson || '');
    }

    // ابنِ البودي بتاع Airtable (بأسماء الحقول)
    const fields: Record<string, any> = {
      clientName,
      phone,
      attachmentUrls: attachments,
      notes: notesMerged,
      service: first(serviceCsv),
      language: first(languageCsv),
      deliveryDuration: first(deliveryCsv),
      paymentMethod,
      status: 'جديدة',
      // لو الأعمدة دي موجودة هتتخزن، لو مش موجودة هيتجاهلها Airtable والسيرفر حاططها كمان في notes
      whatsapp,
      email,
      address,
      jobTitle,
      taskDate,
      totalAmount: totalAmount ? Number(totalAmount) : undefined,
      paidAmount: paidAmount ? Number(paidAmount) : undefined,
      remaining: remaining ? Number(remaining) : undefined,
    };

    // شيل undefined عشان Airtable ما يرفضش
    Object.keys(fields).forEach((k) => fields[k] === undefined && delete fields[k]);

    const atRes = await fetch(`https://api.airtable.com/v0/${AT_BASE}/${encodeURIComponent(AT_TABLE)}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${AT_TOKEN}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ records: [{ fields }], typecast: true }),
    });

    const atJson = await atRes.json();
    if (!atRes.ok) {
      return NextResponse.json(
        { ok: false, error: `Airtable Error: ${atJson?.error?.message || 'Unknown error'}` },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      airtableRecordIds: (atJson?.records || []).map((r: any) => r.id),
      uploaded: {
        cvOld: cvOld.length, certificates: certificates.length, images: images.length,
        payment1: payment1.length, payment2: payment2.length
      }
    });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ ok: false, error: err?.message || 'Server error' }, { status: 500 });
  }
}
