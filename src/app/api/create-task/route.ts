
// src/app/api/create-task/route.ts
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  // لمجرّد الفحص السريع من المتصفح
  return NextResponse.json({ ok: true, hint: "POST formData to this endpoint" });
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();

    const clientName = String(form.get("clientName") ?? "");
    const phone = String(form.get("phone") ?? "");
    const service = String(form.get("service") ?? "");
    const language = String(form.get("language") ?? "");
    const deliveryDuration = String(form.get("deliveryDuration") ?? "");
    const paymentMethod = String(form.get("paymentMethod") ?? "");
    const notes = String(form.get("notes") ?? "");
    const files = form.getAll("files") as File[];

    // تحقق من الحقول الأساسية:
    if (!clientName || !phone || !service || !language || !deliveryDuration || !paymentMethod) {
      return NextResponse.json(
        { ok: false, error: "Missing required fields." },
        { status: 400 },
      );
    }

    // 1) رفع الملفات سيرفر-سيرفر (لو فيه ملفات)
    const attachmentUrls: { url: string }[] = [];
    for (const f of files) {
      const body = new FormData();
      body.append("file", f, f.name);
      const r = await fetch("https://tmp.ninja/upload.php", { method: "POST", body });
      const text = await r.text();
      if (!r.ok) {
        return NextResponse.json(
          { ok: false, error: `Upload failed (${r.status})`, details: text },
          { status: 502 },
        );
      }
      attachmentUrls.push({ url: text.trim() });
    }

    // 2) إرسال إلى Airtable بالمفاتيح من env
    const {
      AIRTABLE_BASE_ID,
      AIRTABLE_TABLE_ID,
      AIRTABLE_PAT,
      AIRTABLE_CLIENT_NAME_FIELD_ID,
      AIRTABLE_PHONE_FIELD_ID,
      AIRTABLE_SERVICE_FIELD_ID,
      AIRTABLE_LANGUAGE_FIELD_ID,
      AIRTABLE_PAYMENT_METHOD_FIELD_ID,
      AIRTABLE_NOTES_FIELD_ID,
      AIRTABLE_ATTACHMENTS_FIELD_ID,
      AIRTABLE_STATUS_FIELD_ID
    } = process.env;
    
    // Using a new placeholder ID to be replaced by the user.
    const AIRTABLE_DELIVERY_DURATION_FIELD_ID = "fld123abc";

    if (!AIRTABLE_BASE_ID || !AIRTABLE_TABLE_ID || !AIRTABLE_PAT || !AIRTABLE_CLIENT_NAME_FIELD_ID || !AIRTABLE_PHONE_FIELD_ID || !AIRTABLE_SERVICE_FIELD_ID || !AIRTABLE_LANGUAGE_FIELD_ID || !AIRTABLE_DELIVERY_DURATION_FIELD_ID || !AIRTABLE_PAYMENT_METHOD_FIELD_ID || !AIRTABLE_NOTES_FIELD_ID || !AIRTABLE_ATTACHMENTS_FIELD_ID || !AIRTABLE_STATUS_FIELD_ID) {
      return NextResponse.json(
        { ok: false, error: "Missing Airtable environment variables for configuration." },
        { status: 500 },
      );
    }

    const airtablePayload = {
      records: [
        {
          fields: {
            [AIRTABLE_CLIENT_NAME_FIELD_ID]: clientName,
            [AIRTABLE_PHONE_FIELD_ID]: phone,
            [AIRTABLE_SERVICE_FIELD_ID]: service,
            [AIRTABLE_LANGUAGE_FIELD_ID]: language,
            [AIRTABLE_DELIVERY_DURATION_FIELD_ID]: deliveryDuration,
            [AIRTABLE_PAYMENT_METHOD_FIELD_ID]: paymentMethod,
            [AIRTABLE_NOTES_FIELD_ID]: notes,
            [AIRTABLE_ATTACHMENTS_FIELD_ID]: attachmentUrls,
            [AIRTABLE_STATUS_FIELD_ID]: "جديدة",
          },
        },
      ],
    };

    const atRes = await fetch(`https://api.airtable.com/v0/${AIRTABLE_BASE_ID}/${AIRTABLE_TABLE_ID}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${AIRTABLE_PAT}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(airtablePayload),
    });

    const atText = await atRes.text();
    // Airtable دائمًا بيرجع JSON، بس خلّينا آمنين:
    let atJson: any;
    try { atJson = JSON.parse(atText); } catch { atJson = { raw: atText }; }

    if (!atRes.ok) {
      const errorMessage = atJson?.error?.message || atJson?.error?.type || atRes.statusText;
      return NextResponse.json(
        { ok: false, error: `Airtable Error: ${errorMessage}`, details: atJson },
        { status: atRes.status },
      );
    }

    return NextResponse.json({ ok: true, airtable: atJson }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || "Unknown error" },
      { status: 500 },
    );
  }
}
