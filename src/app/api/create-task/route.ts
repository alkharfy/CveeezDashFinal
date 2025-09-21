import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  // فحص سريع
  return NextResponse.json({
    ok: true,
    env: {
      AIRTABLE_PAT: !!process.env.AIRTABLE_PAT,
      AIRTABLE_BASE_ID: !!process.env.AIRTABLE_BASE_ID,
      AIRTABLE_TABLE_ID: !!process.env.AIRTABLE_TABLE_ID,
    },
  });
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

    if (!clientName || !phone || !service || !language || !deliveryDuration || !paymentMethod) {
      return NextResponse.json({ ok: false, error: "Missing required fields." }, { status: 400 });
    }

    // 1) رفع المرفقات (اختياري) لسيرفر خارجي
    const attachmentUrls: { url: string }[] = [];
    for (const f of files) {
      const body = new FormData();
      body.append("file", f, f.name);
      const r = await fetch("https://tmp.ninja/upload.php", { method: "POST", body });
      const text = await r.text();
      if (!r.ok) {
        return NextResponse.json(
          { ok: false, error: `Upload failed (${r.status})`, details: text },
          { status: 502 }
        );
      }
      attachmentUrls.push({ url: text.trim() }); // Airtable expects [{url}]
    }

    // 2) إرسال لـ Airtable باستخدام Field IDs الصحيحة
    const baseId = process.env.AIRTABLE_BASE_ID!;
    const tableId = process.env.AIRTABLE_TABLE_ID!;
    const pat = process.env.AIRTABLE_PAT!;
    if (!baseId || !tableId || !pat) {
      return NextResponse.json({ ok: false, error: "Missing Airtable env vars." }, { status: 500 });
    }

    const airtablePayload = {
      typecast: true, // مهم مع single select بالعربي
      records: [
        {
          fields: {
            // clientName
            fldCNBmHIHMz86S59: clientName,
            // phone
            fldiZFyxxoSDaXxaJ: phone,
            // attachmentUrls (Attachment field)
            fldFOLVVbt9X4TOH1: attachmentUrls,
            // notes
            fldmRbV8PxUvg5UIU: notes,
            // service (Single select)
            fld0IBGiqkjMiA5tM: service,
            // language (Single select)
            fldVHr9OPuAEYse97: language,
            // deliveryDuration (Single select) ← هذا كان سبب الخطأ غالبًا
            fldZBezqR7ALxDfcz: deliveryDuration,
            // paymentMethod (Single select)
            fldDtBfB3ELG9wqUO: paymentMethod,
            // status (Single select)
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
        Accept: "application/json",
      },
      body: JSON.stringify(airtablePayload),
    });

    const txt = await atRes.text();
    let json: any = null;
    try { json = JSON.parse(txt); } catch { json = { raw: txt }; }

    if (!atRes.ok) {
      return NextResponse.json(
        { ok: false, error: json?.error?.message || atRes.statusText, details: json },
        { status: atRes.status }
      );
    }

    return NextResponse.json({ ok: true, airtable: json }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ ok: false, error: err?.message || "Unknown error" }, { status: 500 });
  }
}