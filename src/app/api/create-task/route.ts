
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
    const baseId = process.env.AIRTABLE_BASE_ID!;
    const tableId = process.env.AIRTABLE_TABLE_ID!;
    const pat = process.env.AIRTABLE_PAT!;
    if (!baseId || !tableId || !pat) {
      return NextResponse.json(
        { ok: false, error: "Missing Airtable env vars." },
        { status: 500 },
      );
    }

    const airtablePayload = {
      records: [
        {
          fields: {
            // نفس حقولك
            fldCNBmHIHMz86S59: clientName,
            fldiZFyxxoSDaXxaJ: phone,
            fld0IBGiqkjMiA5tM: service,
            fldVHr9OPuAEYse97: language,
            fldR7ALxDfczZBezq: deliveryDuration, // Corrected field ID
            fldDtBfB3ELG9wqUO: paymentMethod,
            fldmRbV8PxUvg5UIU: notes,
            fldFOLVVbt9X4TOH1: attachmentUrls,
            fldnm3POukslNS1Rm: "جديدة",
          },
        },
      ],
    };

    const atRes = await fetch(`https://api.airtable.com/v0/${baseId}/${tableId}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${pat}`,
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
