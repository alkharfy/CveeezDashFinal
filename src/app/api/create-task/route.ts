import { NextResponse } from 'next/server';
import { uploadBuffer } from '@/lib/cloudinary';
import { createAirtableRecord, asAttachmentArray } from '@/lib/airtable';

const CLOUDINARY_FOLDER = process.env.CLOUDINARY_FOLDER || 'tasks';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    const form = await req.formData();

    // === حقول نصية ===
    const fullName       = String(form.get('fullName') || '');
    const jobTitle       = String(form.get('jobTitle') || '');
    const phone          = String(form.get('phone') || '');
    const email          = String(form.get('email') || '');
    const whatsapp       = String(form.get('whatsapp') || '');
    const address        = String(form.get('address') || '');
    const education      = String(form.get('education') || '');
    const skillsText     = String(form.get('skillsText') || '');
    const experienceText = String(form.get('experienceText') || '');
    const taskDate       = String(form.get('taskDate') || '');
    const assignDesigner = String(form.get('assignDesigner') || '');
    const assignModerator= String(form.get('assignModerator') || '');
    const totalAmount    = Number(form.get('totalAmount') || 0);
    const paidAmount     = Number(form.get('paidAmount') || 0);
    const currency       = String(form.get('currency') || 'EGP');
    const paymentMethod  = String(form.get('paymentMethod') || 'instapay');
    const notes          = String(form.get('notes') || '');

    const skillsList     = JSON.parse(String(form.get('skillsList') || '[]')) as string[];
    const experienceList = JSON.parse(String(form.get('experienceList') || '[]'));
    const services       = JSON.parse(String(form.get('services') || '[]')) as Array<{
      type: string; language: string; delivery: string; notes?: string;
    }>;

    // هنختار أول خدمة لتغذية أعمدة single select
    const firstService = services?.[0];
    const serviceType  = firstService?.type || '';
    const language     = firstService?.language || '';
    const delivery     = firstService?.delivery || '';

    // === ملفات ===
    async function collectUploads(field: string) {
      const files = form.getAll(field) as File[];
      const uploaded: { url: string; filename: string }[] = [];
      for (const f of files) {
        if (!f || typeof f.arrayBuffer !== 'function') continue;
        const buf = Buffer.from(await f.arrayBuffer());
        const up  = await uploadBuffer(buf, f.name, `${CLOUDINARY_FOLDER}/${fullName}/${field}`);
        uploaded.push(up);
      }
      return uploaded;
    }

    const cvOld        = await collectUploads('cvOld');
    const certificates = await collectUploads('certificates');
    const images       = await collectUploads('images');
    const payment1     = await collectUploads('payment1');
    const payment2     = await collectUploads('payment2');

    const allAttachments = [
      ...cvOld, ...certificates, ...images, ...payment1, ...payment2,
    ];

    // === تجهيز الداتا لـ Airtable ===
    const fields: Record<string, any> = {
      // الأعمدة الأصلية الموجودة
      clientName: fullName,
      phone,
      service: serviceType,
      language,
      deliveryDuration: delivery,
      paymentMethod,
      notes: notes || JSON.stringify({
        general: notes,
        education,
        skills: skillsText,
        experience: experienceText,
      }),

      // الأعمدة الجديدة
      whatsapp,
      email,
      address,
      jobTitle,
      taskDate: taskDate || undefined, // حقل Date
      totalAmount,
      paidAmount,
      remaining: Math.max(0, (Number(totalAmount) || 0) - (Number(paidAmount) || 0)),
      currency,

      // المرفقات
      attachmentUrls: asAttachmentArray(allAttachments),
      cvOld:          asAttachmentArray(cvOld),
      certificates:   asAttachmentArray(certificates),
      images:         asAttachmentArray(images),
      payment1:       asAttachmentArray(payment1),
      payment2:       asAttachmentArray(payment2),
    };

    // أنشئ السجل في Airtable
    const at = await createAirtableRecord(fields);

    return NextResponse.json({ ok: true, airtable: at });
  } catch (err: any) {
    console.error('Create task error:', err);
    return NextResponse.json(
      { ok: false, error: err?.message || 'Server error' },
      { status: 500 }
    );
  }
}
